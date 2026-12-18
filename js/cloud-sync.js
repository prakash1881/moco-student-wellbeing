
"use strict";

// MOCO TASK CLOUD SYNC
window.MocoCloud = (() => {
    const db = () => window.mocoSupabase;

    async function currentUser() {
        const { data, error } = await db().auth.getUser();
        if (error) throw error;
        if (!data.user) throw new Error("Please log in first.");
        return data.user;
    }

    function taskRecord(task) {
        return {
            title: task.text,
            description: "",
            category: task.category || "Other",
            priority: task.priority || "Medium",
            due_date: task.deadline || null,
            status: task.done ? "completed" : "pending"
        };
    }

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
        return data;
    }

    async function updateTask(id, task) {
        await currentUser();

        const { data, error } = await db()
            .from("tasks")
            .update(taskRecord(task))
            .eq("id", id)
            .select()
            .single();

        if (error) throw error;
        return data;
    }

    async function deleteTask(id) {
        await currentUser();

        const { error } = await db()
            .from("tasks")
            .delete()
            .eq("id", id);

        if (error) throw error;
    }

    async function getTasks() {
        await currentUser();

        const { data, error } = await db()
            .from("tasks")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;
        return data || [];
    }

    // Upload existing local tasks that do not yet have cloud IDs.
    async function syncTasks(localTasks) {
        for (const task of localTasks) {
            if (!task.cloudId) {
                const saved = await saveTask(task);
                task.cloudId = saved.id;
            }
        }

        return await getTasks();
    }

    return {
        saveTask,
        updateTask,
        deleteTask,
        getTasks,
        syncTasks
    };
})();

// Refresh tasks whenever an authenticated session becomes available.
window.mocoTaskAuthListener =
    window.mocoSupabase.auth.onAuthStateChange((event, session) => {
        if (session) {
            setTimeout(() => {
                window.MocoRefreshTasks?.();
            }, 300);
        }
    });
