import { createClient } from "@supabase/supabase-js"

const supabaseUrl = "https://fcloixkjvcxfhekuonwm.supabase.co"

const supabaseAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZjbG9peGtqdmN4Zmhla3VvbndtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODExNzk1MDYsImV4cCI6MjA5Njc1NTUwNn0.Vtj6qfa4PooSBkCR6FfUn_qJcVsHcMsXa-KYN3-PtKc"

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
