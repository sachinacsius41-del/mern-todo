
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    CheckSquare,
    Circle,
    CheckCircle2,
    Clock3,
    Plus,
    Search,
    Trash2,
    Pencil,
    X,
    Check,
    LogOut,
    Menu,
    UserRound,
    ListTodo,
    Sparkles,
    CalendarDays
} from "lucide-react";

import {
    todoAPI,
    profileAPI,
    getAvatarUrl
} from "../services/api";

import { useAuth } from "../context/AuthContext";

const Dashboard = () => {
    const navigate = useNavigate();

    const { user, logout } = useAuth();

    // ======================================
    // STATES
    // ======================================

    const [todos, setTodos] = useState([]);
    const [profile, setProfile] = useState(null);

    const [newTask, setNewTask] = useState("");
    const [search, setSearch] = useState("");
    const [activeFilter, setActiveFilter] = useState("all");

    const [editingId, setEditingId] = useState(null);
    const [editingTitle, setEditingTitle] = useState("");

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    // ======================================
    // FETCH TODOS
    // ======================================

    const fetchTodos = async () => {
        try {
            setError("");

            const data = await todoAPI.getAll();

            setTodos(Array.isArray(data) ? data : []);
        } catch (err) {
            setError(err.message || "Unable to load your tasks.");
        } finally {
            setLoading(false);
        }
    };

    // ======================================
    // FETCH LATEST PROFILE
    // ======================================

    const fetchProfile = async () => {
        try {
            const data = await profileAPI.getProfile();

            setProfile(data.user || null);
        } catch (err) {
            console.error("Unable to load dashboard profile:", err.message);
        }
    };

    // ======================================
    // LOAD DASHBOARD DATA
    // ======================================

    useEffect(() => {
        fetchTodos();
        fetchProfile();
    }, []);

    // ======================================
    // TASK STATISTICS
    // ======================================

    const totalTasks = todos.length;

    const completedTasks = todos.filter(
        (todo) => todo.completed
    ).length;

    const pendingTasks = totalTasks - completedTasks;

    const completionPercentage = totalTasks
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0;

    // ======================================
    // FILTER AND SEARCH
    // ======================================

    const filteredTodos = useMemo(() => {
        return todos.filter((todo) => {
            const matchesSearch = todo.title
                .toLowerCase()
                .includes(search.toLowerCase());

            const matchesFilter =
                activeFilter === "all" ||
                (activeFilter === "pending" && !todo.completed) ||
                (activeFilter === "completed" && todo.completed);

            return matchesSearch && matchesFilter;
        });
    }, [todos, search, activeFilter]);

    // ======================================
    // ADD TASK
    // ======================================

    const handleAddTask = async (e) => {
        e.preventDefault();

        const title = newTask.trim();

        if (!title) return;

        if (title.length > 200) {
            setError("Task title cannot exceed 200 characters.");
            return;
        }

        try {
            setSubmitting(true);
            setError("");

            const createdTodo = await todoAPI.create(title);

            setTodos((previous) => [
                createdTodo,
                ...previous
            ]);

            setNewTask("");

        } catch (err) {
            setError(err.message || "Unable to add task.");
        } finally {
            setSubmitting(false);
        }
    };

    // ======================================
    // TOGGLE TASK
    // ======================================

    const handleToggleTask = async (todo) => {
        try {
            setError("");

            const updatedTodo = await todoAPI.update(
                todo._id,
                {
                    completed: !todo.completed
                }
            );

            setTodos((previous) =>
                previous.map((item) =>
                    item._id === todo._id
                        ? updatedTodo
                        : item
                )
            );

        } catch (err) {
            setError(err.message || "Unable to update task.");
        }
    };

    // ======================================
    // START EDITING
    // ======================================

    const startEditing = (todo) => {
        setEditingId(todo._id);
        setEditingTitle(todo.title);
    };

    // ======================================
    // SAVE EDITED TASK
    // ======================================

    const handleSaveEdit = async (id) => {
        const title = editingTitle.trim();

        if (!title) {
            setError("Task title cannot be empty.");
            return;
        }

        if (title.length > 200) {
            setError("Task title cannot exceed 200 characters.");
            return;
        }

        try {
            setError("");

            const updatedTodo = await todoAPI.update(
                id,
                { title }
            );

            setTodos((previous) =>
                previous.map((todo) =>
                    todo._id === id
                        ? updatedTodo
                        : todo
                )
            );

            setEditingId(null);
            setEditingTitle("");

        } catch (err) {
            setError(err.message || "Unable to edit task.");
        }
    };

    // ======================================
    // DELETE TASK
    // ======================================

    const handleDeleteTask = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this task?"
        );

        if (!confirmed) return;

        try {
            setError("");

            await todoAPI.delete(id);

            setTodos((previous) =>
                previous.filter((todo) => todo._id !== id)
            );

        } catch (err) {
            setError(err.message || "Unable to delete task.");
        }
    };

    // ======================================
    // LOGOUT
    // ======================================

    const handleLogout = async () => {
        try {
            await logout();

            navigate("/login", {
                replace: true
            });
        } catch (err) {
            setError(err.message || "Unable to log out.");
        }
    };

    // ======================================
    // OPEN PROFILE
    // ======================================

    const handleOpenProfile = () => {
        setMobileMenuOpen(false);
        navigate("/profile");
    };

    // ======================================
    // USER DISPLAY
    // ======================================

    const displayName =
        profile?.nickname?.trim() ||
        user?.nickname?.trim() ||
        profile?.name ||
        user?.name ||
        "User";

    const userEmail =
        profile?.email ||
        user?.email ||
        "";

    const userInitial = displayName
        .charAt(0)
        .toUpperCase();

    const avatarUrl = getAvatarUrl(
        profile?.avatarUrl || user?.avatarUrl
    );

    const today = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    });

    // ======================================
    // AVATAR COMPONENT
    // ======================================

    const ProfileAvatar = ({ className }) => (
        <div className={className}>
            {avatarUrl ? (
                <img
                    src={avatarUrl}
                    alt={`${displayName}'s profile`}
                    className="dashboard-avatar-image"
                />
            ) : (
                userInitial
            )}
        </div>
    );

    // ======================================
    // RENDER
    // ======================================

    return (
        <div className="dashboard-layout">

            {/* MOBILE OVERLAY */}

            {mobileMenuOpen && (
                <div
                    className="sidebar-overlay"
                    onClick={() => setMobileMenuOpen(false)}
                />
            )}

            {/* SIDEBAR */}

            <aside
                className={`dashboard-sidebar ${
                    mobileMenuOpen ? "sidebar-open" : ""
                }`}
            >

                {/* BRAND */}

                <div className="sidebar-brand">

                    <div className="brand-logo">
                        <ListTodo size={23} />
                    </div>

                    <span>TaskFlow</span>

                    <button
                        className="sidebar-close"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-label="Close navigation"
                    >
                        <X size={20} />
                    </button>

                </div>

                {/* WORKSPACE */}

                <div className="sidebar-section">

                    <span className="sidebar-section-title">
                        WORKSPACE
                    </span>

                    <button
                        className="sidebar-link active"
                        onClick={() => {
                            setActiveFilter("all");
                            setMobileMenuOpen(false);
                        }}
                    >
                        <LayoutDashboard size={19} />
                        <span>Dashboard</span>
                    </button>

                    <button
                        className="sidebar-link"
                        onClick={() => {
                            setActiveFilter("all");

                            document.getElementById("tasks-section")
                                ?.scrollIntoView({
                                    behavior: "smooth"
                                });

                            setMobileMenuOpen(false);
                        }}
                    >
                        <CheckSquare size={19} />
                        <span>My Tasks</span>

                        <span className="sidebar-count">
                            {totalTasks}
                        </span>
                    </button>

                    <button
                        className="sidebar-link"
                        onClick={handleOpenProfile}
                    >
                        <UserRound size={19} />
                        <span>My Profile</span>
                    </button>

                </div>

                {/* TASK STATUS */}

                <div className="sidebar-section">

                    <span className="sidebar-section-title">
                        TASK STATUS
                    </span>

                    <button
                        className={`sidebar-link ${
                            activeFilter === "pending" ? "active" : ""
                        }`}
                        onClick={() => {
                            setActiveFilter("pending");
                            setMobileMenuOpen(false);

                            document.getElementById("tasks-section")
                                ?.scrollIntoView({
                                    behavior: "smooth"
                                });
                        }}
                    >
                        <Circle size={18} />
                        <span>Pending</span>

                        <span className="sidebar-count">
                            {pendingTasks}
                        </span>
                    </button>

                    <button
                        className={`sidebar-link ${
                            activeFilter === "completed" ? "active" : ""
                        }`}
                        onClick={() => {
                            setActiveFilter("completed");
                            setMobileMenuOpen(false);

                            document.getElementById("tasks-section")
                                ?.scrollIntoView({
                                    behavior: "smooth"
                                });
                        }}
                    >
                        <CheckCircle2 size={19} />
                        <span>Completed</span>

                        <span className="sidebar-count">
                            {completedTasks}
                        </span>
                    </button>

                </div>

                {/* SIDEBAR BOTTOM */}

                <div className="sidebar-bottom">

                    <div className="sidebar-tip">

                        <div className="tip-icon">
                            <Sparkles size={18} />
                        </div>

                        <strong>Stay productive</strong>

                        <p>
                            Small steps every day lead to big results.
                        </p>

                    </div>

                    {/* SIDEBAR USER PROFILE */}

                    <div className="sidebar-user">

                        <button
                            type="button"
                            className="user-avatar"
                            onClick={handleOpenProfile}
                            title="Open My Profile"
                        >
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt="Profile"
                                    className="dashboard-avatar-image"
                                />
                            ) : (
                                userInitial
                            )}
                        </button>

                        <div className="sidebar-user-info">

                            <strong>{displayName}</strong>

                            <span>{userEmail}</span>

                        </div>

                        <button
                            className="logout-icon"
                            onClick={handleLogout}
                            title="Logout"
                            aria-label="Logout"
                        >
                            <LogOut size={18} />
                        </button>

                    </div>

                </div>

            </aside>

            {/* MAIN CONTENT */}

            <main className="dashboard-main">

                {/* TOPBAR */}

                <header className="dashboard-topbar">

                    <div className="topbar-left">

                        <button
                            className="mobile-menu-button"
                            onClick={() => setMobileMenuOpen(true)}
                            aria-label="Open navigation"
                        >
                            <Menu size={22} />
                        </button>

                        <div>

                            <div className="breadcrumb">
                                Workspace <span>/</span> Dashboard
                            </div>

                            <h2>Dashboard</h2>

                        </div>

                    </div>

                    <div className="topbar-right">

                        <div className="topbar-date">
                            <CalendarDays size={17} />
                            <span>{today}</span>
                        </div>

                        {/* TOP RIGHT PROFILE PICTURE */}

                        <button
                            type="button"
                            className="topbar-avatar"
                            onClick={handleOpenProfile}
                            title="Open My Profile"
                        >
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt="Profile"
                                    className="dashboard-avatar-image"
                                />
                            ) : (
                                userInitial
                            )}
                        </button>

                    </div>

                </header>

                {/* PAGE CONTENT */}

                <div className="dashboard-content">

                    {/* WELCOME */}

                    <section className="welcome-section">

                        <div>

                            <span className="welcome-eyebrow">
                                YOUR PERSONAL WORKSPACE
                            </span>

                            <h1>
                                Welcome back, {displayName}!
                            </h1>

                            <p>
                                Stay focused and make today productive.
                            </p>

                        </div>

                        <div className="welcome-decoration">
                            <Sparkles size={30} />
                        </div>

                    </section>

                    {/* ERROR MESSAGE */}

                    {error && (
                        <div className="dashboard-error">

                            <span>{error}</span>

                            <button
                                onClick={() => setError("")}
                                aria-label="Dismiss error"
                            >
                                <X size={17} />
                            </button>

                        </div>
                    )}

                    {/* STATISTICS */}

                    <section className="stats-grid">

                        <div className="stat-card">

                            <div className="stat-top">

                                <div className="stat-icon purple">
                                    <ListTodo size={21} />
                                </div>

                                <span className="stat-label">
                                    TOTAL TASKS
                                </span>

                            </div>

                            <h3>{totalTasks}</h3>

                            <p>All your tasks in one place</p>

                        </div>

                        <div className="stat-card">

                            <div className="stat-top">

                                <div className="stat-icon orange">
                                    <Clock3 size={21} />
                                </div>

                                <span className="stat-label">
                                    PENDING
                                </span>

                            </div>

                            <h3>{pendingTasks}</h3>

                            <p>Tasks waiting to be completed</p>

                        </div>

                        <div className="stat-card">

                            <div className="stat-top">

                                <div className="stat-icon green">
                                    <CheckCircle2 size={21} />
                                </div>

                                <span className="stat-label">
                                    COMPLETED
                                </span>

                            </div>

                            <h3>{completedTasks}</h3>

                            <p>Tasks successfully completed</p>

                        </div>

                        <div className="stat-card progress-stat">

                            <div className="stat-top">

                                <div className="stat-icon blue">
                                    <Sparkles size={21} />
                                </div>

                                <span className="stat-label">
                                    COMPLETION RATE
                                </span>

                            </div>

                            <h3>{completionPercentage}%</h3>

                            <div className="progress-track">

                                <div
                                    className="progress-fill"
                                    style={{
                                        width: `${completionPercentage}%`
                                    }}
                                />

                            </div>

                        </div>

                    </section>

                    {/* TASK SECTION */}

                    <section
                        className="tasks-section"
                        id="tasks-section"
                    >

                        <div className="tasks-heading">

                            <div>

                                <h2>My Tasks</h2>

                                <p>
                                    Manage your daily activities.
                                </p>

                            </div>

                            <span className="task-total-badge">
                                {totalTasks} Tasks
                            </span>

                        </div>

                        {/* ADD TASK */}

                        <form
                            className="add-task-form"
                            onSubmit={handleAddTask}
                        >

                            <Plus size={20} />

                            <input
                                type="text"
                                placeholder="What do you need to do?"
                                value={newTask}
                                onChange={(e) =>
                                    setNewTask(e.target.value)
                                }
                                maxLength={200}
                            />

                            <button
                                type="submit"
                                disabled={submitting || !newTask.trim()}
                            >
                                {submitting ? (
                                    "Adding..."
                                ) : (
                                    <>
                                        <Plus size={17} />
                                        Add Task
                                    </>
                                )}
                            </button>

                        </form>

                        {/* FILTER AND SEARCH */}

                        <div className="task-toolbar">

                            <div className="task-filters">

                                {[
                                    { value: "all", label: "All Tasks" },
                                    { value: "pending", label: "Pending" },
                                    { value: "completed", label: "Completed" }
                                ].map((filter) => (
                                    <button
                                        key={filter.value}
                                        className={
                                            activeFilter === filter.value
                                                ? "filter-button active"
                                                : "filter-button"
                                        }
                                        onClick={() =>
                                            setActiveFilter(filter.value)
                                        }
                                    >
                                        {filter.label}
                                    </button>
                                ))}

                            </div>

                            <div className="task-search">

                                <Search size={17} />

                                <input
                                    type="text"
                                    placeholder="Search tasks..."
                                    value={search}
                                    onChange={(e) =>
                                        setSearch(e.target.value)
                                    }
                                />

                            </div>

                        </div>

                        {/* TASK LIST */}

                        <div className="task-list">

                            {loading ? (

                                <div className="task-empty">
                                    <div className="spinner" />
                                    <p>Loading your tasks...</p>
                                </div>

                            ) : filteredTodos.length === 0 ? (

                                <div className="task-empty">

                                    <div className="empty-icon">
                                        <CheckSquare size={27} />
                                    </div>

                                    <h3>
                                        {search
                                            ? "No matching tasks"
                                            : activeFilter === "completed"
                                            ? "No completed tasks yet"
                                            : activeFilter === "pending"
                                            ? "No pending tasks"
                                            : "No tasks yet"}
                                    </h3>

                                    <p>
                                        {search
                                            ? "Try a different search term."
                                            : "Add a new task to get started."}
                                    </p>

                                </div>

                            ) : (

                                filteredTodos.map((todo) => (

                                    <div
                                        className={`task-item ${
                                            todo.completed
                                                ? "task-completed"
                                                : ""
                                        }`}
                                        key={todo._id}
                                    >

                                        <button
                                            className={`task-check ${
                                                todo.completed ? "checked" : ""
                                            }`}
                                            onClick={() =>
                                                handleToggleTask(todo)
                                            }
                                            title={
                                                todo.completed
                                                    ? "Mark as pending"
                                                    : "Mark as completed"
                                            }
                                        >
                                            {todo.completed && (
                                                <Check size={15} />
                                            )}
                                        </button>

                                        {editingId === todo._id ? (

                                            <input
                                                className="edit-task-input"
                                                value={editingTitle}
                                                onChange={(e) =>
                                                    setEditingTitle(e.target.value)
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        handleSaveEdit(todo._id);
                                                    }

                                                    if (e.key === "Escape") {
                                                        setEditingId(null);
                                                        setEditingTitle("");
                                                    }
                                                }}
                                                autoFocus
                                            />

                                        ) : (

                                            <div className="task-item-content">

                                                <span className="task-item-title">
                                                    {todo.title}
                                                </span>

                                                <span className="task-item-status">
                                                    {todo.completed
                                                        ? "Completed"
                                                        : "In progress"}
                                                </span>

                                            </div>

                                        )}

                                        <div className="task-actions">

                                            {editingId === todo._id ? (

                                                <>
                                                    <button
                                                        className="task-action save"
                                                        onClick={() =>
                                                            handleSaveEdit(todo._id)
                                                        }
                                                        title="Save changes"
                                                    >
                                                        <Check size={17} />
                                                    </button>

                                                    <button
                                                        className="task-action"
                                                        onClick={() => {
                                                            setEditingId(null);
                                                            setEditingTitle("");
                                                        }}
                                                        title="Cancel"
                                                    >
                                                        <X size={17} />
                                                    </button>
                                                </>

                                            ) : (

                                                <>
                                                    <button
                                                        className="task-action"
                                                        onClick={() =>
                                                            startEditing(todo)
                                                        }
                                                        title="Edit task"
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        className="task-action delete"
                                                        onClick={() =>
                                                            handleDeleteTask(todo._id)
                                                        }
                                                        title="Delete task"
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>
                                                </>

                                            )}

                                        </div>

                                    </div>

                                ))

                            )}

                        </div>

                    </section>

                    {/* FOOTER */}

                    <footer className="dashboard-footer">

                        <span>Made for better productivity.</span>

                        <span>
                            TaskFlow © {new Date().getFullYear()}
                        </span>

                    </footer>

                </div>

            </main>

        </div>
    );
};

export default Dashboard;
