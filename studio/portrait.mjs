// Server-only adapter for a Workers AI binding. No persistent storage or public endpoint.
// Caller must authorize the job, reserve quota and supply a decoded, normalized,
// metadata-free single-pet image (max 1024 px per side). Never pass arbitrary uploads.
export const styles = Object.freeze({
  velvet: "Oil portrait on linen, a burgundy velvet curtain behind the animal, one soft side light, warm umber shadows, small amber catchlights and luminous fine whiskers.",
  hibiscus: "Botanical gouache on cream paper. Celadon palm leaves and coral hibiscus flowers frame the sitter in a bright tropical courtyard. Hand-painted fine fur and gentle daylight.",
  lantern: "Cobalt night riverside, an amber paper lantern, distant Malaysian shophouse windows reflected in water. Broken strokes of oil paint and a fine gold edge light on the sitter."
});
export async function renderPortrait(ai, normalized, style, seed) {
  if (!Object.hasOwn(styles,style)) throw new RangeError("Unknown portrait style");
  if (!(normalized instanceof Blob) || !["image/jpeg","image/png"].includes(normalized.type)
      || !normalized.size || normalized.size > 4*1024*1024) throw new TypeError("Invalid normalized input");
  if (!Number.isInteger(seed) || seed<1 || seed>2147483647) throw new RangeError("Seed outside range");
  const prompt = [
    "Paint the single pet in the reference photo. Retain its exact facial proportions, asymmetric coat markings, eye colors, ear shapes, muzzle and head angle.",
    "Use a natural animal pose with the entire head inside the frame. No human features, costumes, invented accessories, lettering, signatures or borders.",
    styles[style]
  ].join(" ");
  const form = new FormData();
  form.set("input_image_0",normalized,normalized.type==="image/png"?"pet.png":"pet.jpg");
  for (const [field,value] of Object.entries({prompt,seed,width:1536,height:1920})) form.set(field,String(value));
  const encoded = new Response(form);
  return ai.run("@cf/black-forest-labs/flux-2-klein-4b", {
    multipart:{body:encoded.body,contentType:encoded.headers.get("content-type")}
  });
}
