
"use strict";

// ======================================
// MOCO TASK CLOUD SYNC — SUPABASE
// ======================================

window.MocoCloud = (() => {

    // ----------------------------------
    // 1. SUPABASE CONNECTION
    // ----------------------------------

    function db() {
        if (!window.mocoSupabase) {
            throw new Error("Supabase is not initialized. Check supabase.js.");
        }

        return window.mocoSupabase;
    }

    // ----------------------------------
    // 2. CURRENT USER
    // ----------------------------------

    async function currentUser() {
        const { data, error } = await db().auth.getUser();

        if (error) throw error;

        if (!data?.user) {
            throw new Error("Please log in first.");
        }

        return data.user;
    }

    // ----------------------------------
    // 3. VALIDATE AND FORMAT TASK
    // ----------------------------------

    function taskRecord(task) {
        if (!task || typeof task !== "object") {
            throw new Error("Invalid task data.");
        }

        const title = String(task.text || "").trim();

        if (!title) {
            throw new Error("Task title cannot be empty.");
        }

        return {
            title,
            description: "",
            category: task.category || "Other",
            priority: task.priority || "Medium",
            due_date: task.deadline || null,
            status: task.done ? "completed" : "pending"
        };
    }

    // ----------------------------------
    // 4. SAVE NEW TASK TO CLOUD
    // ----------------------------------

    async function saveTask(task) {
        const user = await currentUser();

        const { data, error } = await db()
            .from("tasks")
            .insert({
                ...taskRecord(task),
                user_id: user.id
            })
            .select()
            .single();

        if (error) throw error;

        // Keep cloud ID on the local task.
        if (task && typeof task === "object") {
            task.cloudId = data.id;
        }

        return data;
    }

    // ----------------------------------
    // 5. UPDATE EXISTING CLOUD TASK
    // ----------------------------------

    async function updateTask(id, task) {
        if (!id) {
            throw new Error("Cloud task ID is missing.");
        }

        const user = await currentUser();

        const { data, error } = await db()
            .from("tasks")
            .update(taskRecord(task))
            .eq("id", id)
            .eq("user_id", user.id)
            .select()
            .single();

        if (error) throw error;

        return data;
    }

    // ----------------------------------
    // 6. DELETE CLOUD TASK
    // ----------------------------------

    async function deleteTask(id) {
        if (!id) {
            throw new Error("Cloud task ID is missing.");
        }

        const user = await currentUser();

        const { error } = await db()
            .from("tasks")
            .delete()
            .eq("id", id)
            .eq("user_id", user.id);

        if (error) throw error;

        return true;
    }

    // ----------------------------------
    // 7. GET LOGGED-IN USER'S TASKS
    // ----------------------------------

    async function getTasks() {
        const user = await currentUser();

        const { data, error } = await db()
            .from("tasks")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        return data || [];
    }

    // ----------------------------------
    // 8. SYNC LOCAL TASKS TO CLOUD
    // ----------------------------------

    async function syncTasks(localTasks = []) {
        if (!Array.isArray(localTasks)) {
            throw new Error("Local tasks must be an array.");
        }

        await currentUser();

        const results = [];

        for (const task of localTasks) {

            // Ignore invalid local entries.
            if (!task || !String(task.text || "").trim()) {
                continue;
            }

            // Upload only tasks without cloud IDs.
            if (!task.cloudId) {
                const saved = await saveTask(task);
                task.cloudId = saved.id;
            }

            results.push(task);
        }

        return await getTasks();
    }

    // ----------------------------------
    // 9. REFRESH TASKS AFTER LOGIN
    // ----------------------------------

    let refreshTimer = null;

    function scheduleTaskRefresh() {
        if (refreshTimer) {
            clearTimeout(refreshTimer);
        }

        refreshTimer = setTimeout(() => {
            refreshTimer = null;

            if (typeof window.MocoRefreshTasks === "function") {
                Promise.resolve(window.MocoRefreshTasks())
                    .catch(error => {
                        console.error(
                            "MOCO task refresh failed:",
                            error
                        );
                    });
            }
        }, 500);
    }

    // ----------------------------------
    // 10. AUTHENTICATION LISTENER
    // ----------------------------------

    let authSubscription = null;

    function initializeAuthListener() {
        const supabase = db();

        if (authSubscription) {
            return;
        }

        const { data, error } = supabase.auth.onAuthStateChange(
            (event, session) => {

                if (
                    session &&
                    (event === "SIGNED_IN" || event === "INITIAL_SESSION")
                ) {
                    // Run outside the auth callback.
                    scheduleTaskRefresh();
                }

                if (event === "SIGNED_OUT") {
                    if (refreshTimer) {
                        clearTimeout(refreshTimer);
                        refreshTimer = null;
                    }
                }
            }
        );

        if (error) {
            console.error("MOCO auth listener error:", error);
            return;
        }

        authSubscription = data.subscription;
    }

    // Initialize authentication listener.
    initializeAuthListener();

    // ----------------------------------
    // 11. PUBLIC FUNCTIONS
    // ----------------------------------

    return {
        currentUser,
        saveTask,
        updateTask,
        deleteTask,
        getTasks,
        syncTasks
    };

})();

console.log("MOCO Cloud Sync initialized successfully!");
