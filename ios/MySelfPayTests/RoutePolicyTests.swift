import XCTest
@testable import MySelfPay
final class RoutePolicyTests: XCTestCase {
    func testOnlyProductionHTTPSHostsAreTrusted() {
        XCTAssertTrue(RoutePolicy.isTrusted(RoutePolicy.home))
        for raw in ["http://myselfpay.onesmarter.com/", "https://myselfpay.onesmarter.com.evil.test/", "https://example.com/", "https://myselfpay.onesmarter.com:444/"] { XCTAssertFalse(RoutePolicy.isTrusted(URL(string: raw)!)) }
    }
    func testCenterAndLegalLinksStayInApp() {
        XCTAssertEqual(RoutePolicy.appURL(URL(string: "https://myselfpay.onesmarter.com/center-login")!).fragment, "center-pro/sign-in")
        XCTAssertEqual(RoutePolicy.appURL(URL(string: "https://myselfpay.onesmarter.com/privacy-terms/")!).fragment, "privacy-terms")
    }
    func testPrivateRequestLinksAreNotSavedAsLastRoute() {
        XCTAssertTrue(RoutePolicy.canRemember("search")); XCTAssertTrue(RoutePolicy.canRemember("facility/public-center"))
        XCTAssertFalse(RoutePolicy.canRemember("request/reference/private-token")); XCTAssertFalse(RoutePolicy.canRemember("login"))
    }
    func testUnsafeSchemesNeverOpenExternally() {
        XCTAssertFalse(RoutePolicy.canOpenExternally(URL(string: "javascript:alert(1)")!))
        XCTAssertFalse(RoutePolicy.canOpenExternally(URL(string: "file:///etc/passwd")!))
        XCTAssertTrue(RoutePolicy.canOpenExternally(URL(string: "tel:15555550101")!))
    }
}
