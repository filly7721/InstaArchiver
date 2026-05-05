import { type NextRequest } from "next/server";
import { importFolders, type FolderUpload } from "@/lib/import";

// The client uploads a flat list of .json files, each with a relative path
// like "messages/inbox/<folder>/message_1.json" or "<folder>/message_1.json".
// We group files by their immediate parent directory; that directory name is
// the conversation's folder name.
export async function POST(request: NextRequest) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "expected multipart/form-data" }, { status: 400 });
  }

  const files = formData.getAll("files");
  const paths = formData.getAll("paths");
  if (files.length === 0 || files.length !== paths.length) {
    return Response.json(
      { error: "upload must include matching 'files' and 'paths' entries" },
      { status: 400 },
    );
  }

  const grouped = new Map<string, string[]>();
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const rel = String(paths[i]).replace(/\\/g, "/");
    if (!(file instanceof Blob)) continue;
    if (!rel.toLowerCase().endsWith(".json")) continue;

    const segments = rel.split("/").filter(Boolean);
    if (segments.length < 2) continue; // need a parent folder
    const folderName = segments[segments.length - 2];

    const text = await file.text();
    const arr = grouped.get(folderName) ?? [];
    arr.push(text);
    grouped.set(folderName, arr);
  }

  if (grouped.size === 0) {
    return Response.json(
      { error: "no .json files inside a folder were found in the upload" },
      { status: 400 },
    );
  }

  const uploads: FolderUpload[] = [...grouped.entries()].map(([folderName, jsons]) => ({
    folderName,
    jsons,
  }));

  const result = importFolders(uploads);
  return Response.json(result);
}
