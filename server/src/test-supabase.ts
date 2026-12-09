
import { supabase } from "./lib/supabase.client.js";

async function main() {
  const { data, error } = await supabase
    .from("document_chunks")
    .select("id")
    .limit(1);

  if (error) {
    throw error;
  }

  console.log("Supabase connection successful!");
  console.log("Existing records:", data.length);
}

main().catch(console.error);
