require 'xcodeproj'

project_path = 'ios/RawRun.xcodeproj'
project = Xcodeproj::Project.open(project_path)
app = project.targets.find { |target| target.name == 'RawRun' }
abort 'RawRun iOS target missing. Run Expo prebuild and pod install first.' unless app

test = project.targets.find { |target| target.name == 'RawRunUITests' }
unless test
  test = project.new_target(:ui_test_bundle, 'RawRunUITests', :ios, '15.1')
  test.add_dependency(app)
end
source = test.source_build_phase.files_references.find { |file| file.path&.end_with?('/RawRunUITests.swift') }
if source
  source.path = '../tests/simulator/RawRunUITests.swift'
else
  source = project.main_group.new_file('../tests/simulator/RawRunUITests.swift')
  test.source_build_phase.add_file_reference(source)
end
test.build_configurations.each do |config|
  config.build_settings.merge!(
    'PRODUCT_NAME' => test.name,
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.rawrun.mobile.uitests',
    'TEST_TARGET_NAME' => app.name,
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'SWIFT_VERSION' => '5.0',
    'TARGETED_DEVICE_FAMILY' => '1'
  )
end
project.save

scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(app)
scheme.add_test_target(test)
scheme.set_launch_target(app)
scheme.test_action.build_configuration = 'Release'
scheme.save_as(project_path, 'RawRunSimulatorQA')
