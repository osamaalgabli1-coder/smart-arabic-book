CREATE OR REPLACE FUNCTION public.merge_offline_patch(base jsonb, changes jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE result jsonb := coalesce(base, '{}'::jsonb); change jsonb; collection jsonb; field text; row_id text;
BEGIN
 IF jsonb_typeof(changes) <> 'array' THEN RAISE EXCEPTION 'Invalid changes'; END IF;
 FOREACH field IN ARRAY ARRAY['clients','categories','cashboxes','vouchers','transfers'] LOOP
  IF NOT result ? field THEN result := jsonb_set(result, ARRAY[field], '[]'::jsonb, true); END IF;
 END LOOP;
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