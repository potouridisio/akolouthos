import UIKit

// Nearly empty. SwiftUI owns the window, and a scene delegate that implements
// scene(_:openURLContexts:) would take URL delivery away from App.swift's .onOpenURL.
// This exists so per-scene UIKit APIs that SwiftUI does not surface have somewhere to go.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    // Η οθόνη μένει αναμμένη όσο φαίνεται η εφαρμογή: στο αναλόγιο δεν πρέπει να σβήνει στη μέση ενός ύμνου
    // (όπως το FLAG_KEEP_SCREEN_ON της MainActivity στο Android). Ξανά σε κάθε επιστροφή στο προσκήνιο.
    func sceneDidBecomeActive(_ scene: UIScene) {
        UIApplication.shared.isIdleTimerDisabled = true
    }
}
