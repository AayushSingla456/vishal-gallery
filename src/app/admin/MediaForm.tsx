"use client";
import { useState } from "react";
import { prepare, finish } from "./upload";
export default function Upload({ target }: { target: string }) {
  const [message, set] = useState("");
  const site = ["photos", "banners"].includes(target);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const f = data.get("asset") as File;
        const model = !site && /\.glb$/i.test(f.name);
        if (f.size > (model ? 25 : 8) * 1048576) return set("File too large");
        const type = model ? "model/gltf-binary" : f.type;
        set("Uploading…");
        try {
          const { url, path } = await prepare(type);
          const response = await fetch(url, {
            method: "PUT",
            headers: { "Content-Type": type },
            body: f,
          });
          if (!response.ok) throw Error();
          if(!await finish(path, type, target, String(data.get("alt")))) throw Error();
          form.reset();
          set("Uploaded");
        } catch {
          set("Upload failed. Check file type, dimensions and size.");
        }
      }}
    >
      <label>
        Photo up to 8 MB{!site ? " or GLB up to 25 MB" : ""}
        <input
          name="asset"
          required
          type="file"
          accept={".jpg,.jpeg,.webp,.png,.avif" + (site ? "" : ",.glb")}
        />
      </label>
      <label>
        Accessible description
        <input required name="alt" maxLength={200} />
      </label>
      <button disabled={message === "Uploading…"}>Upload</button>
      <span role="status">{message}</span>
    </form>
  );
}
