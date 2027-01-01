const fs = require("node:fs");
const file = "node_modules/expo-location/ios/LocationUtils.swift";
const src = fs.readFileSync(file, "utf8");
const marker =
  '    "timestamp": location.timestamp.timeIntervalSince1970 * 1000';
const addition =
  '    "mocked": location.sourceInformation?.isSimulatedBySoftware ?? true,';
if (!src.includes(addition)) {
  if (!src.includes(marker))
    throw Error(
      "Review iOS location source checks before upgrading expo-location",
    );
  fs.writeFileSync(file, src.replace(marker, addition + "\n" + marker));
}
