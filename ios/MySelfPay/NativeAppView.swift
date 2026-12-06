import SwiftUI
import UIKit
import WebKit

struct SharedPage: Identifiable { let id = UUID(); let url: URL }
struct NativeAppView: View {
    @StateObject private var browser = AppBrowser()
    var body: some View {
        VStack(spacing: 0) {
            if browser.isOffline {
                Text("Internet connection required for current centers, prices and bookings.")
                    .font(.footnote).foregroundStyle(.secondary).padding(10).frame(maxWidth: .infinity)
                    .background(Color(uiColor: .secondarySystemBackground))
            }
            ZStack {
                WebContainer(browser: browser)
                if let failure = browser.failure {
                    VStack(spacing: 16) {
                        Image(systemName: "wifi.exclamationmark").font(.largeTitle).foregroundStyle(.secondary)
                        Text("Connect to MySelfPay").font(.title2.bold())
                        Text(failure).font(.body).multilineTextAlignment(.center).foregroundStyle(.secondary)
                        Button("Try again", action: browser.reload).buttonStyle(.borderedProminent).tint(.red)
                    }.padding(28).frame(maxWidth: .infinity, maxHeight: .infinity).background(.background)
                }
                if browser.isLoading && browser.failure == nil {
                    ProgressView("Opening MySelfPay…").padding(20).background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14))
                }
            }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            HStack {
                Button(action: browser.back) { Image(systemName: "chevron.left") }.accessibilityLabel("Back")
                Spacer()
                Button(action: browser.forward) { Image(systemName: "chevron.right") }.disabled(!browser.canGoForward).accessibilityLabel("Forward")
                Spacer()
                Button(action: browser.share) { Image(systemName: "square.and.arrow.up") }.accessibilityLabel("Share page")
                Spacer()
                Button(action: browser.reload) { Image(systemName: "arrow.clockwise") }.accessibilityLabel("Reload")
            }
            .font(.system(size: 19, weight: .medium)).tint(Color(red: 0.70, green: 0.08, blue: 0.14))
            .buttonStyle(NativeToolbarButton()).padding(.horizontal, 24).padding(.vertical, 4).background(.bar)
        }
        .sheet(item: $browser.sharedPage) { item in ShareSheet(url: item.url) }
    }
}
struct NativeToolbarButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.frame(width: 44, height: 44).opacity(configuration.isPressed ? 0.5 : 1)
    }
}
struct ShareSheet: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> UIActivityViewController { UIActivityViewController(activityItems: [url], applicationActivities: nil) }
    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}
struct WebContainer: UIViewRepresentable {
    @ObservedObject var browser: AppBrowser
    func makeUIView(context: Context) -> WKWebView { browser.makeWebView() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
