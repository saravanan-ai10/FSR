export const SGT_TIMEZONE = 'Asia/Singapore';

/**
 * Given a UTC date string from the database, convert it to a string formatted for <input type="datetime-local"> 
 * strictly in SGT, ignoring the browser's local timezone.
 * Example return: "2026-06-08T09:00"
 */
export const toSGTInputString = (utcString: string | null | undefined): string => {
  if (!utcString) return '';
  const date = new Date(utcString);
  if (isNaN(date.getTime())) return '';
  
  // SGT is UTC+8
  const sgtTime = date.getTime() + (8 * 60 * 60 * 1000);
  const sgtDate = new Date(sgtTime);
  
  const yyyy = sgtDate.getUTCFullYear();
  const mm = String(sgtDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(sgtDate.getUTCDate()).padStart(2, '0');
  const hh = String(sgtDate.getUTCHours()).padStart(2, '0');
  const min = String(sgtDate.getUTCMinutes()).padStart(2, '0');
  
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
};

/**
 * Same as above but rounds the minutes to the nearest 15 mins.
 */
export const toSGTInputStringRounded = (utcString: string | null | undefined): string => {
  if (!utcString) return '';
  const date = new Date(utcString);
  if (isNaN(date.getTime())) return '';
  
  const minutes = date.getUTCMinutes();
  const roundedMinutes = Math.round(minutes / 15) * 15;
  date.setUTCMinutes(roundedMinutes);
  date.setUTCSeconds(0);
  date.setUTCMilliseconds(0);
  
  // SGT is UTC+8
  const sgtTime = date.getTime() + (8 * 60 * 60 * 1000);
  const sgtDate = new Date(sgtTime);
  
  const yyyy = sgtDate.getUTCFullYear();
  const mm = String(sgtDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(sgtDate.getUTCDate()).padStart(2, '0');
  const hh = String(sgtDate.getUTCHours()).padStart(2, '0');
  const min = String(sgtDate.getUTCMinutes()).padStart(2, '0');
  
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
};

/**
 * Given a string from <input type="datetime-local">, interpret it as SGT and return the UTC ISO string for the database.
 * If the string already contains a timezone offset, it relies on normal Date parsing.
 */
export const parseSGTInputToUTC = (localString: string | null | undefined): string | null => {
  if (!localString) return null;
  
  // If it's a raw datetime-local string like "2026-06-08T09:00", it has no timezone info.
  // We append +08:00 to force it to be interpreted as SGT.
  const isTimezoneAgnostic = !localString.includes('Z') && !localString.includes('+') && !localString.split('T')[1]?.includes('-');
  const finalStr = isTimezoneAgnostic ? `${localString}+08:00` : localString;
  
  const date = new Date(finalStr);
  if (isNaN(date.getTime())) return null;
  return date.toISOString();
};

/**
 * Format a UTC date string to SGT for display purposes (e.g. 08/06/2026, 09:00 AM)
 */
export const formatSGTDisplay = (utcString: string | null | undefined, options?: Intl.DateTimeFormatOptions): string => {
  if (!utcString) return '';
  const date = new Date(utcString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleString('en-GB', { timeZone: SGT_TIMEZONE, ...options });
};

/**
 * Format just the date to SGT for display
 */
export const formatSGTDate = (utcString: string | null | undefined): string => {
  return formatSGTDisplay(utcString, { year: 'numeric', month: 'numeric', day: 'numeric' });
};

/**
 * Format just the time to SGT for display
 */
export const formatSGTTime = (utcString: string | null | undefined): string => {
  return formatSGTDisplay(utcString, { hour: '2-digit', minute: '2-digit', hour12: true });
};
