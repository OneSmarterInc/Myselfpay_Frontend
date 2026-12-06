import Foundation

enum RoutePolicy {
    static let home = URL(string: "https://myselfpay.onesmarter.com/#home")!
    static let hosts: Set<String> = ["myselfpay.onesmarter.com", "myselfpay-frontend.vercel.app"]
    static func isTrusted(_ url: URL) -> Bool {
        url.scheme?.lowercased() == "https" && hosts.contains(url.host?.lowercased() ?? "") && (url.port == nil || url.port == 443)
    }
    static func appURL(_ url: URL) -> URL {
        guard isTrusted(url) else { return url }
        let path = url.path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        if ["privacy-terms", "about", "contact", "for-imaging-centers"].contains(path) {
            return URL(string: "https://myselfpay.onesmarter.com/#" + path)!
        }
        if path == "center-login" || path == "center-portal" {
            return URL(string: "https://myselfpay.onesmarter.com/#center-pro/sign-in")!
        }
        return url
    }
    static func canRemember(_ fragment: String) -> Bool {
        ["home", "search", "agent"].contains(fragment) || fragment.range(of: "^facility/[A-Za-z0-9_%.-]+$", options: .regularExpression) != nil
    }
    static func canOpenExternally(_ url: URL) -> Bool {
        ["https", "http", "tel", "mailto"].contains(url.scheme?.lowercased() ?? "")
    }
}
