CREATE TABLE public.offline_account_states (user_id uuid PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb, version bigint NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.offline_account_states TO authenticated;
GRANT ALL ON public.offline_account_states TO service_role;
ALTER TABLE public.offline_account_states ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own offline state" ON public.offline_account_states FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE TABLE public.offline_applied_changes (scope text NOT NULL, operation_id text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(scope, operation_id));
GRANT ALL ON public.offline_applied_changes TO service_role;
ALTER TABLE public.offline_applied_changes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service sync ledger" ON public.offline_applied_changes FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE OR REPLACE FUNCTION public.merge_offline_patch(base jsonb, changes jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE result jsonb := coalesce(base, '{}'::jsonb); change jsonb; collection jsonb; field text; row_id text;
BEGIN
 IF jsonb_typeof(changes) <> 'array' THEN RAISE EXCEPTION 'Invalid changes'; END IF;
 FOR change IN SELECT value FROM jsonb_array_elements(changes) LOOP
  field := change->>'collection'; row_id := change->>'id';
  IF field NOT IN ('clients','categories','cashboxes','vouchers','transfers','invoices','operations','company','settings') THEN RAISE EXCEPTION 'Invalid collection'; END IF;
  IF row_id IS NOT NULL THEN
   SELECT coalesce(jsonb_agg(value), '[]'::jsonb) INTO collection FROM jsonb_array_elements(coalesce(result->field, '[]'::jsonb)) WHERE value->>'id' IS DISTINCT FROM row_id;
   IF NOT coalesce((change->>'deleted')::boolean,false) THEN collection := collection || jsonb_build_array(change->'value'); END IF;
   result := jsonb_set(result, ARRAY[field], collection, true);
  ELSE
   result := jsonb_set(result, ARRAY[field], coalesce(result->field, '{}'::jsonb) || coalesce(change->'value', '{}'::jsonb), true);
  END IF;
 END LOOP;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.merge_offline_patch(jsonb,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.merge_offline_patch(jsonb,jsonb) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.apply_account_offline_change(p_operation_id text, p_changes jsonb, p_seed jsonb DEFAULT '{}'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE actor uuid := auth.uid(); current_row public.offline_account_states%ROWTYPE; scope_key text;
BEGIN
 IF actor IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
 IF length(p_operation_id) > 200 OR length(p_operation_id) < 1 THEN RAISE EXCEPTION 'Invalid operation ID'; END IF;
 scope_key := 'account:' || actor::text;
 INSERT INTO public.offline_account_states(user_id, data) VALUES(actor, p_seed) ON CONFLICT(user_id) DO NOTHING;
 SELECT * INTO current_row FROM public.offline_account_states WHERE user_id = actor FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.offline_applied_changes WHERE scope = scope_key AND operation_id = p_operation_id) THEN
  current_row.data := public.merge_offline_patch(current_row.data, p_changes);
  UPDATE public.offline_account_states SET data = current_row.data, version = version + 1, updated_at = now() WHERE user_id = actor RETURNING * INTO current_row;
  INSERT INTO public.offline_applied_changes(scope,operation_id) VALUES(scope_key,p_operation_id);
 END IF;
 RETURN jsonb_build_object('data',current_row.data,'version',current_row.version);
END $$;
REVOKE ALL ON FUNCTION public.apply_account_offline_change(text,jsonb,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_account_offline_change(text,jsonb,jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.apply_workspace_offline_change(p_code text, p_device_id text, p_operation_id text, p_changes jsonb, p_seed jsonb DEFAULT '{}'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE workspace uuid; snapshot public.sync_snapshots%ROWTYPE; scope_key text;
BEGIN
 SELECT w.id INTO workspace FROM public.sync_workspaces w JOIN public.sync_devices d ON d.workspace_id = w.id WHERE w.code = upper(trim(p_code)) AND d.device_id = p_device_id AND d.status = 'approved';
 IF workspace IS NULL THEN RAISE EXCEPTION 'Device not approved'; END IF;
 scope_key := 'workspace:' || workspace::text;
 INSERT INTO public.sync_snapshots(workspace_id,data,version) VALUES(workspace,p_seed,0) ON CONFLICT(workspace_id) DO NOTHING;
 SELECT * INTO snapshot FROM public.sync_snapshots WHERE workspace_id = workspace FOR UPDATE;
 IF NOT EXISTS(SELECT 1 FROM public.offline_applied_changes WHERE scope = scope_key AND operation_id = p_operation_id) THEN
  snapshot.data := public.merge_offline_patch(snapshot.data, p_changes);
  UPDATE public.sync_snapshots SET data = snapshot.data, version = version + 1, updated_at = now(), updated_by = p_device_id WHERE workspace_id = workspace RETURNING * INTO snapshot;
  INSERT INTO public.offline_applied_changes(scope,operation_id) VALUES(scope_key,p_operation_id);
 END IF;
 RETURN jsonb_build_object('data',snapshot.data,'version',snapshot.version);
END $$;
REVOKE ALL ON FUNCTION public.apply_workspace_offline_change(text,text,text,jsonb,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_workspace_offline_change(text,text,text,jsonb,jsonb) TO service_role;