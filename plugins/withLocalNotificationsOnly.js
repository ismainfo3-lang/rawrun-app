const { withEntitlementsPlist } = require('expo/config-plugins');
// Local notifications do not require APNs or paid Apple membership.
module.exports = config => withEntitlementsPlist(config, config => {
  delete config.modResults['aps-environment'];
  return config;
});
