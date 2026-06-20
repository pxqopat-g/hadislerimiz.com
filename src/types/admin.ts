export interface AdminProfile {
  id: string;
  email: string;
  is_super_admin: boolean;
  created_at: string;
}

export interface HadithFormData {
  content: string;
  narrator: string;
  source: string;
  explanation?: string;
}