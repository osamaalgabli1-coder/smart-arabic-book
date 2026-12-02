import cairo400 from '@fontsource/cairo/400.css?inline';
import cairo600 from '@fontsource/cairo/600.css?inline';
import cairo700 from '@fontsource/cairo/700.css?inline';
import cairo800 from '@fontsource/cairo/800.css?inline';
import tajawal400 from '@fontsource/tajawal/400.css?inline';
import tajawal700 from '@fontsource/tajawal/700.css?inline';
import tajawal800 from '@fontsource/tajawal/800.css?inline';
// Font faces only: the PDF renderer cannot parse the app's OKLCH theme.
export const pdfFontStyles = [cairo400, cairo600, cairo700, cairo800, tajawal400, tajawal700, tajawal800].join('\n');
