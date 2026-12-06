import Combine
import Foundation
import Network
import UIKit
import WebKit

@MainActor
final class AppBrowser: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    @Published var isLoading = true
    @Published var isOffline = false
    @Published var canGoForward = false
    @Published var failure: String?
    private weak var web: WKWebView?
    private var currentURL = RoutePolicy.home
    private let monitor = NWPathMonitor()
    private let monitorQueue = DispatchQueue(label: "MySelfPay.Connection")
    override init() {
        super.init()
        monitor.pathUpdateHandler = { [weak self] path in
            DispatchQueue.main.async { self?.isOffline = path.status != .satisfied }
        }
        monitor.start(queue: monitorQueue)
        if let fragment = UserDefaults.standard.string(forKey: "lastPublicRoute"), RoutePolicy.canRemember(fragment) {
            currentURL = URL(string: "https://myselfpay.onesmarter.com/#" + fragment) ?? RoutePolicy.home
        }
    }
    deinit { monitor.cancel() }
    func makeWebView() -> WKWebView {
        let config = WKWebViewConfiguration()
        config.applicationNameForUserAgent = "MySelfPayiOS/1.0"
        config.websiteDataStore = .default()
        config.userContentController.add(self, name: "routeChanged")
        let script = """
        (function(){function changed(){window.webkit.messageHandlers.routeChanged.postMessage(location.href);}window.addEventListener('hashchange',changed);window.addEventListener('popstate',changed);changed();})();
        """
        config.userContentController.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self; view.uiDelegate = self
        view.isOpaque = false; view.backgroundColor = .systemBackground
        view.scrollView.backgroundColor = .systemBackground
        view.scrollView.contentInsetAdjustmentBehavior = .never
        let edge = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(edgeBack(_:)))
        edge.edges = .left
        view.addGestureRecognizer(edge)
        self.web = view
        view.load(URLRequest(url: currentURL, cachePolicy: .reloadIgnoringLocalCacheData))
        return view
    }
    func reload() {
        failure = nil; isLoading = true
        web?.load(URLRequest(url: currentURL, cachePolicy: .reloadIgnoringLocalCacheData))
    }
    func back() {
        web?.evaluateJavaScript("""
        (function(){var d=document.querySelector('dialog[open]');if(d){var b=d.querySelector('.flow-close,#closeModal,#nativeCloseMenu');if(b)b.click();else d.close();return true;}var n=document.querySelector('.notification-trigger[aria-expanded=true]');if(n){n.click();return true;}if(window.myselfpayCloseOverlay&&window.myselfpayCloseOverlay())return true;return window.myselfpayGoBack?window.myselfpayGoBack():false;})()
        """) { [weak self] value, _ in
            guard let self else { return }
            if value as? Bool != true {
                if self.web?.canGoBack == true { self.web?.goBack() }
                else if self.currentURL != RoutePolicy.home { self.currentURL = RoutePolicy.home; self.reload() }
            }
        }
    }
    func forward() { web?.goForward() }
    @objc private func edgeBack(_ gesture: UIScreenEdgePanGestureRecognizer) {
        if gesture.state == .ended && gesture.translation(in: gesture.view).x > 45 { back() }
    }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let origin = message.frameInfo.request.url, RoutePolicy.isTrusted(origin), let raw = message.body as? String, let url = URL(string: raw), RoutePolicy.isTrusted(url) else { return }
        currentURL = url; canGoForward = web?.canGoForward ?? false
        if let fragment = url.fragment, RoutePolicy.canRemember(fragment) { UserDefaults.standard.set(fragment, forKey: "lastPublicRoute") }
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if action.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        if RoutePolicy.isTrusted(url) {
            let normalized = RoutePolicy.appURL(url)
            if normalized != url { decisionHandler(.cancel); webView.load(URLRequest(url: normalized)); return }
            if action.targetFrame == nil { decisionHandler(.cancel); webView.load(URLRequest(url: url)); return }
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
            if RoutePolicy.canOpenExternally(url) { UIApplication.shared.open(url) }
        }
    }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { isLoading = true; failure = nil }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        isLoading = false; failure = nil; canGoForward = webView.canGoForward
        if let url = webView.url, RoutePolicy.isTrusted(url) { currentURL = url }
    }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { failed(error) }
    private func failed(_ error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        isLoading = false; failure = "Check your internet connection, then try again."
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { reload() }
}
