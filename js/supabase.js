
const SUPABASE_URL = "https://zbzzbsribcyfxpghhfnj.supabase.co";
const SUPABASE_KEY = "sb_publishable_veprNoDm2dSCmmsvXaywEw_rru_OeQG";

window.mocoSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("MOCO Supabase client initialized successfully!");
