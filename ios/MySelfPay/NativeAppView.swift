import SwiftUI
import WebKit

// The web content uses the exact Android native-app UI. No additional iOS toolbar.
struct NativeAppView: View {
    @StateObject private var browser = AppBrowser()
    var body: some View {
        ZStack {
            WebContainer(browser: browser)
            if let failure = browser.failure {
                VStack(spacing: 16) {
                    Text("Connect to MySelfPay").font(.title2.bold())
                    Text(failure).font(.body).multilineTextAlignment(.center).foregroundStyle(.secondary)
                    Button("Try again", action: browser.reload).buttonStyle(.borderedProminent).tint(Color(red: 0.72, green: 0.10, blue: 0.15))
                }.padding(28).frame(maxWidth: .infinity, maxHeight: .infinity).background(.background)
            }
            if browser.isLoading && browser.failure == nil {
                ProgressView("Opening MySelfPay…").padding(20).background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
            }
        }
    }
}
struct WebContainer: UIViewRepresentable {
    @ObservedObject var browser: AppBrowser
    func makeUIView(context: Context) -> WKWebView { browser.makeWebView() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
