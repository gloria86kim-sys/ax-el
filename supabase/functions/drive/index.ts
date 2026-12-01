// 교수 이름으로 공유 드라이브 폴더의 강의계획서 PDF를 찾고 내려받는 함수
// 필요한 Secrets: GOOGLE_API_KEY(Drive API 사용 설정), WORKSHOP_CODE, DRIVE_ROOT(선택, 기본값은 아래 폴더)
// 폴더는 "링크가 있는 모든 사용자" 보기 권한이어야 함
const ROOT = Deno.env.get("DRIVE_ROOT") ?? "1WRaMG-ondQOKhTmRGN0lOfUhvgkbe45j";
const KEY = Deno.env.get("GOOGLE_API_KEY") ?? "";
const CODE = Deno.env.get("WORKSHOP_CODE") ?? "";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-ws-code",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};
type F = { id: string; name: string; path: string[] };
let INDEX: F[] | null = null;
let BUILT = 0;

async function list(folder: string) {
  const out: { id: string; name: string; mimeType: string }[] = [];
  let token = "";
  do {
    const u = new URL("https://www.googleapis.com/drive/v3/files");
    u.searchParams.set("q", `'${folder}' in parents and trashed=false`);
    u.searchParams.set("fields", "nextPageToken,files(id,name,mimeType)");
    u.searchParams.set("pageSize", "1000");
    u.searchParams.set("key", KEY);
    if (token) u.searchParams.set("pageToken", token);
    const r = await fetch(u);
    if (!r.ok) throw new Error(`Drive ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    out.push(...j.files);
    token = j.nextPageToken ?? "";
  } while (token);
  return out;
}

async function build(force = false) {
  if (INDEX && !force && Date.now() - BUILT < 10 * 60 * 1000) return INDEX;
  const files: F[] = [];
  let queue: { id: string; path: string[] }[] = [{ id: ROOT, path: [] }];
  while (queue.length) {
    const batch = queue.splice(0, 8);
    const res = await Promise.all(batch.map((b) => list(b.id).then((l) => ({ b, l }))));
    for (const { b, l } of res) for (const f of l) {
      if (f.mimeType === "application/vnd.google-apps.folder") queue.push({ id: f.id, path: [...b.path, f.name] });
      else if (f.mimeType === "application/pdf") files.push({ id: f.id, name: f.name, path: b.path });
    }
  }
  INDEX = files;
  BUILT = Date.now();
  return files;
}

const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!CODE || req.headers.get("x-ws-code") !== CODE) return json({ error: "입장 코드가 맞지 않아요" }, 403);
  if (!KEY) return json({ error: "GOOGLE_API_KEY가 설정되지 않았어요" }, 500);
  try {
    const u = new URL(req.url);
    const idx = await build(u.searchParams.get("refresh") === "1");
    const name = (u.searchParams.get("name") ?? "").replace(/\s+/g, "");
    const id = u.searchParams.get("id") ?? "";
    if (name) {
      if (name.length < 2) return json({ files: [] });
      const hit = idx.filter((f) => f.name.replace(/\.pdf$/i, "").split("_").map((x) => x.replace(/\s+/g, "")).includes(name)).map((f) => {
        const p = f.name.replace(/\.pdf$/i, "").split("_").map((x) => x.trim());
        const semTok = p.find((x) => /^\d{4}-\d/.test(x)) ?? "";
        const secTok = p.find((x) => /분반$/.test(x)) ?? "";
        const rest = p.filter((x) => x.replace(/\s+/g, "") !== name && x !== semTok && x !== secTok && !/^\d+$/.test(x) && !/^(국문|영문)$/.test(x));
        const course = rest.sort((x, y) => y.length - x.length)[0] ?? f.name;
        const sem = semTok ? semTok.replace(/^(\d{4}-\d).*$/, "$1학기") : (f.path.find((x) => /학기/.test(x)) ?? "").replace(/^.*?(\d{4}-\d학기).*$/, "$1");
        return { id: f.id, course, section: secTok, sem, file: f.name };
      });
      return json({ files: hit });
    }
    if (id) {
      if (!idx.some((f) => f.id === id)) return json({ error: "목록에 없는 파일이에요" }, 404);
      const r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media&key=${KEY}`);
      if (!r.ok) return json({ error: `Drive ${r.status}` }, 502);
      return new Response(r.body, { headers: { ...CORS, "Content-Type": "application/pdf" } });
    }
    return json({ error: "name 또는 id가 필요해요" }, 400);
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
