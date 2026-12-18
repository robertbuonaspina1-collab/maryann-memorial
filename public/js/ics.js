/* Calendar file builder shared by the page and the static feed (build/make_ics.js). */
(function (root) {
  'use strict';
  function icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function fold(line) { var out = []; while (line.length > 73) { out.push(line.slice(0, 73)); line = ' ' + line.slice(73); } out.push(line); return out.join('\r\n'); }
  var VTZ = {
    'America/New_York': ['BEGIN:VTIMEZONE', 'TZID:America/New_York', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0400', 'TZNAME:EDT', 'DTSTART:19700308T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0500', 'TZNAME:EST', 'DTSTART:19701101T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD', 'END:VTIMEZONE'],
    'Europe/Rome': ['BEGIN:VTIMEZONE', 'TZID:Europe/Rome', 'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT', 'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD', 'END:VTIMEZONE']
  };
  function buildICS(events) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maryann Buonaspina Memorial//Memorial Masses//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Memorial Masses for Maryann Buonaspina'];
    var tzs = {}; events.forEach(function (e) { if (e.time && VTZ[e.tz]) tzs[e.tz] = 1; }); Object.keys(tzs).forEach(function (t) { L = L.concat(VTZ[t]); });
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    events.forEach(function (e) {
      var d = e.date.replace(/-/g, '');
      L.push('BEGIN:VEVENT'); L.push('UID:' + e.id + '@maryann-buonaspina-memorial'); L.push('DTSTAMP:' + stamp);
      if (e.time && VTZ[e.tz]) L.push('DTSTART;TZID=' + e.tz + ':' + d + 'T' + e.time.replace(':', '') + '00'); else L.push('DTSTART;VALUE=DATE:' + d);
      L.push(fold('SUMMARY:' + icsEscape('Memorial Mass for Maryann Buonaspina' + (e.status === 'provisional' ? ' (time to be confirmed)' : ''))));
      L.push(fold('LOCATION:' + icsEscape([e.church, e.address].filter(Boolean).join(', '))));
      L.push(fold('DESCRIPTION:' + icsEscape([e.intention, e.note].filter(Boolean).join(' '))));
      L.push('STATUS:' + (e.status === 'provisional' ? 'TENTATIVE' : 'CONFIRMED')); L.push('TRANSP:TRANSPARENT'); L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.join('\r\n') + '\r\n';
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = buildICS; else root.MemorialICS = buildICS;
})(typeof window !== 'undefined' ? window : this);
