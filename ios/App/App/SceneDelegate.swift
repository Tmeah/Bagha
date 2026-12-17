import UIKit
import Capacitor

/// Bagha's app background (#F3F7F1). Used behind the web view so any area the
/// web view does not paint shows the app colour instead of black.
let baghaBackground = UIColor(red: 0xF3 / 255.0, green: 0xF7 / 255.0, blue: 0xF1 / 255.0, alpha: 1)

/// Keeps the Capacitor web view pinned to the full window on every layout pass.
/// The StatusBar plugin can move/shrink the web view (it is the root view), which
/// left black bands above and below the page on iPhone. The page handles the
/// safe areas itself with env(safe-area-inset-*).
class BaghaBridgeViewController: CAPBridgeViewController {
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = baghaBackground
        webView?.isOpaque = true
        webView?.backgroundColor = baghaBackground
        webView?.scrollView.backgroundColor = baghaBackground
        webView?.scrollView.contentInsetAdjustmentBehavior = .never
    }

    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        pinToWindow()
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        pinToWindow()
        // Plugins finish their own setup on viewDidAppear; re-pin just after.
        DispatchQueue.main.async { [weak self] in self?.pinToWindow() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) { [weak self] in self?.pinToWindow() }
    }

    private func pinToWindow() {
        guard let window = view.window else { return }
        let target = window.bounds
        if view.frame != target {
            view.frame = target
        }
        if let webView = webView, webView !== view, webView.frame != view.bounds {
            webView.frame = view.bounds
        }
    }
}

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.backgroundColor = baghaBackground
        window?.rootViewController = BaghaBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
