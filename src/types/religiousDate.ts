export interface ReligiousDate {
  id: number;
  hijri_date: string;
  hijri_start?: string;
  hijri_end?: string;
  gregorian_date: string;
  start_date?: string;
  end_date?: string;
  name: string;
  year: number;
  type: 'kandil' | 'bayram' | 'arefe' | 'three_months' | 'new_year' | 'ashura' | 'ramazan';
  celebration_message?: string | null;
}