const { withEntitlementsPlist } = require('expo/config-plugins');
// Local notifications do not require APNs or paid Apple membership.
// Declare this plugin before expo-notifications because Expo executes plist mods in reverse order.
module.exports = config => withEntitlementsPlist(config, config => {
  delete config.modResults['aps-environment'];
  return config;
});
