import XCTest

final class RawRunUITests: XCTestCase {
    override func setUp() {
        continueAfterFailure = false
    }

    private func tab(_ name: String, in app: XCUIApplication) {
        let control = app.descendants(matching: .any)["tab-" + name].firstMatch
        XCTAssertTrue(control.waitForExistence(timeout: 10), "Missing tab: \(name)")
        control.tap()
    }

    func testMainTabsAndReleaseLabVisibility() {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.staticTexts["Hoy."].waitForExistence(timeout: 20))

        tab("Correr", in: app)
        XCTAssertTrue(app.staticTexts["LISTO PARA SALIR"].exists)
        XCTAssertTrue(app.staticTexts["TIEMPO ACTIVO"].exists)

        tab("Actividad", in: app)
        XCTAssertTrue(app.staticTexts["Actividad."].exists)

        tab("Perfil", in: app)
        XCTAssertTrue(app.staticTexts["Perfil."].exists)
        XCTAssertFalse(app.buttons["Abrir modo desarrollador"].exists)

        let screenshot = XCTAttachment(screenshot: app.screenshot())
        screenshot.name = "RawRun Profile Release"
        screenshot.lifetime = .keepAlways
        add(screenshot)
    }

    func testPublicFeedShowsSignInForGuest() {
        let app = XCUIApplication()
        app.launch()
        tab("Comunidad", in: app)
        XCTAssertTrue(app.staticTexts["Comunidad."].exists)

        let feed = app.buttons["Abrir Raw Moments"]
        for _ in 0..<4 where !feed.isHittable { app.swipeUp() }
        XCTAssertTrue(feed.isHittable)
        feed.tap()
        XCTAssertTrue(app.staticTexts["Inicia sesión."].waitForExistence(timeout: 10))

        app.buttons["Cerrar"].tap()
        XCTAssertTrue(app.staticTexts["Momentos reales."].exists)
    }
}
