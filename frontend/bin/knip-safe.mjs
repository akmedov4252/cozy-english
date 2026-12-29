// knip's default TS parser asks oxc-parser for a ~2GiB raw-transfer buffer per
// file, which fails on this machine's limited RAM. KNIP_DISABLE_RAW_TRANSFER=1
// makes it fall back to the regular (slower, much smaller) parse path.
process.env.KNIP_DISABLE_RAW_TRANSFER = "1";
await import("../node_modules/knip/bin/knip.js");
