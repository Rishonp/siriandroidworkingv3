//
//  AppShortcuts.swift
//  rishtodo
//
//  Created by kshitij  pandey on 13/08/25.
//

// AppShortcuts.swift
import AppIntents

@available(iOS 16.0, *)
struct RishTodoShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: AddTaskIntent(),
            phrases: [
                "Add task to  \(.applicationName)",
                "Add a task to  \(.applicationName)",
                "Create task in  \(.applicationName)",
                "New task in  \(.applicationName)"
            ],
            shortTitle: "Add Task",
            systemImageName: "plus.circle"
        )
    }
}
