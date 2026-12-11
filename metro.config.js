const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const emptyModulePath = path.resolve(__dirname, "scripts/empty-module.js");

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  // expo-symbols (transitive via expo-router) eagerly imports 7 weights (~6.7 MB) of
  // @expo-google-fonts/material-symbols even though this app only uses MaterialCommunityIcons.
  if (
    moduleName === "@expo-google-fonts/material-symbols" ||
    moduleName.startsWith("@expo-google-fonts/material-symbols/")
  ) {
    return {
      filePath: emptyModulePath,
      type: "sourceFile",
    };
  }

  if (defaultResolveRequest) {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
