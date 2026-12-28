"use server";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { client } from "@/lib/server/data";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
const group = z.enum(["photos", "banners"]);
const types = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "model/gltf-binary",
];
export async function prepare(mime: string) {
  const { user } = await requireAdmin(true);
  if (!types.includes(mime)) throw Error();
  const path = user.id + "/" + crypto.randomUUID();
  const { data, error } = await client(true)
    .storage.from("gallery-inbox")
    .createSignedUploadUrl(path);
  if (error) throw Error();
  return { path, url: data.signedUrl };
}
function validateModel(b: Buffer) {
  if (
    b.toString("ascii", 0, 4) !== "glTF" ||
    b.readUInt32LE(4) !== 2 ||
    b.readUInt32LE(8) !== b.length ||
    b.readUInt32LE(12) > 2000000 ||
    b.toString("ascii", 16, 20) !== "JSON"
  )
    throw Error();
  const json = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
  if (
    json.asset.version !== "2.0" ||
    /"uri"\s*:/.test(JSON.stringify(json)) ||
    json.nodes.length > 1000 ||
    json.meshes.length > 500 ||
    (json.images?.length || 0) > 16 ||
    json.accessors.reduce(
      (sum: number, a: { count: number }) =>
        sum + z.number().int().positive().parse(a.count),
      0,
    ) > 5000000
  )
    throw Error();
}
export async function finish(
  path: string,
  mime: string,
  target: string,
  alt: string,
) {
  const { user, db } = await requireAdmin(true);
  if (
    !path.startsWith(user.id + "/") ||
    !z.uuid().safeParse(path.split("/")[1]).success ||
    path.split("/").length !== 2
  )
    throw Error();
  const storage = client(true).storage;
  const inbox = storage.from("gallery-inbox");
  try {
    const { data } = await inbox.download(path);
    if (!data || !types.includes(mime)) throw Error();
    const model = mime === types[4];
    if (data.size > (model ? 25 : 8) * 1048576) throw Error();
    const input = Buffer.from(await data.arrayBuffer());
    let body: Buffer;
    if (model) {
      validateModel(input);
      body = input;
    } else {
      const image = sharp(input, { limitInputPixels: 32000000 });
      if (
        !["jpeg", "png", "webp", "heif"].includes(
          (await image.metadata()).format || "",
        )
      )
        throw Error();
      body = await image
        .rotate()
        .resize(2200, 2200, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
    }
    const file = crypto.randomUUID() + (model ? ".glb" : ".webp");
    const bucket = storage.from(model ? "gallery-models" : "gallery-images");
    const alt_text = z.string().trim().min(1).max(200).parse(alt);
    if (model || !group.safeParse(target).success) z.uuid().parse(target);
    if (
      (
        await bucket.upload(file, body, {
          contentType: model ? mime : "image/webp",
        })
      ).error
    )
      throw Error();
    try {
      if (group.safeParse(target).success) {
        const key = group.parse(target);
        const { data } = await db
          .from("site_settings")
          .select("*")
          .single()
          .throwOnError();
        await db
          .from("site_settings")
          .update({ [key]: [...data[key], { file, alt_text }] })
          .eq("singleton", true)
          .throwOnError();
      } else
        await db
          .from("product_media")
          .insert({
            product_id: target,
            storage_path: file,
            kind: model ? "model" : "photo",
            alt_text,
          })
          .throwOnError();
    } catch {
      await bucket.remove([file]);
      throw Error();
    }
    revalidatePath("/admin");
    return true;
  } catch {
    return false;
  } finally {
    await inbox.remove([path]);
  }
}
export async function detach(form: FormData) {
  const { db } = await requireAdmin(true);
  const key = group.parse(form.get("key"));
  const { data } = await db
    .from("site_settings")
    .select("*")
    .single()
    .throwOnError();
  await db
    .from("site_settings")
    .update({
      [key]: data[key].filter(
        (a: { file: string }) => a.file !== form.get("file"),
      ),
    })
    .eq("singleton", true)
    .throwOnError();
  revalidatePath("/admin");
}
