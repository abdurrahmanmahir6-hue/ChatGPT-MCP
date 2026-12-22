import { cp, mkdir, rm } from "node:fs/promises";

await rm("bundle", { recursive: true, force: true });
await mkdir("bundle/server", { recursive: true });
await cp("dist", "bundle/server", { recursive: true });
await cp("manifest.json", "bundle/manifest.json");
await cp("LICENSE.SIWC", "bundle/LICENSE.SIWC");
await cp("vendor/siwc-local/LICENSE", "bundle/server/LICENSE.SIWC-LOCAL");
await cp("node_modules", "bundle/server/node_modules", { recursive: true, dereference: true });
