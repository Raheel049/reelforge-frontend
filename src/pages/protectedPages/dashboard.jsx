import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  LogOut,
  Trash2,
  Play,
  Film,
  CheckCircle2,
  Clock,
  Loader2,
  FolderOpen,
  RefreshCw,
} from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/useAuth';
import styles from './dashboard.module.css';

const STATUS_LABELS = {
  draft: 'Draft',
  processing: 'Processing',
  completed: 'Completed',
  failed: 'Failed',
};

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [listError, setListError] = useState('');

  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [description, setDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [busyProjectId, setBusyProjectId] = useState(null);

  const fetchProjects = useCallback(async () => {
    try {
      setIsLoadingProjects(true);
      setListError('');
      const response = await api.get('/project/all-project', {
        params: { page: 1, limit: 50, sort: 'newest' },
      });

      if (response.data?.status) {
        setProjects(response.data.data || []);
      } else {
        setListError(response.data?.message || 'Could not load your projects.');
      }
    } catch (error) {
      if (error.response?.status === 401) {
        await logout();
        navigate('/login', { replace: true });
        return;
      }
      setListError(
        error.response?.data?.message || 'Could not load your projects.'
      );
    } finally {
      setIsLoadingProjects(false);
    }
  }, [logout, navigate]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const createProjectHandler = async (e) => {
    e.preventDefault();
    setFormError('');
    setSuccessMessage('');

    if (!title.trim() || !prompt.trim()) {
      setFormError('Please enter a title and a video idea.');
      return;
    }

    try {
      setIsCreating(true);

      // 1. Create the project with the user's short prompt.
      const createResponse = await api.post('/project/create-project', {
        title: title.trim(),
        prompt: prompt.trim(),
        description: description.trim(),
      });

      if (!createResponse.data?.status) {
        setFormError(createResponse.data?.message || 'Could not create the project.');
        return;
      }

      const project = createResponse.data.data;

      // 2. Ask the backend to expand the prompt and generate the video.
      const generateResponse = await api.post(`/generateVideo/${project._id}/generate`);

      if (generateResponse.data?.status) {
        setSuccessMessage('Video generated successfully.');
      } else {
        setSuccessMessage(
          generateResponse.data?.message ||
            'Project created. You can try generating the video again from the list.'
        );
      }

      setTitle('');
      setPrompt('');
      setDescription('');
      await fetchProjects();
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        'Something went wrong. Please try again.';
      // The project may already exist even if generation failed.
      if (error.response?.status !== 401) {
        setFormError(msg);
        fetchProjects();
      } else {
        await logout();
        navigate('/login', { replace: true });
      }
    } finally {
      setIsCreating(false);
    }
  };

  const generateAgainHandler = async (projectId) => {
    setFormError('');
    setSuccessMessage('');
    try {
      setBusyProjectId(projectId);
      const response = await api.post(`/generateVideo/${projectId}/generate`);
      if (response.data?.status) {
        setSuccessMessage('Video generated successfully.');
      } else {
        setFormError(response.data?.message || 'Could not generate the video.');
      }
      await fetchProjects();
    } catch (error) {
      setFormError(
        error.response?.data?.message || 'Could not generate the video.'
      );
      await fetchProjects();
    } finally {
      setBusyProjectId(null);
    }
  };

  const deleteHandler = async (projectId) => {
    setFormError('');
    setSuccessMessage('');
    try {
      setBusyProjectId(projectId);
      const response = await api.delete(`/project/delete-project/${projectId}`);
      if (response.data?.status) {
        setProjects((prev) => prev.filter((p) => p._id !== projectId));
      } else {
        setFormError(response.data?.message || 'Could not delete the project.');
      }
    } catch (error) {
      setFormError(
        error.response?.data?.message || 'Could not delete the project.'
      );
    } finally {
      setBusyProjectId(null);
    }
  };

  const logoutHandler = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const totalProjects = projects.length;
  const completedProjects = projects.filter((p) => p.status === 'completed').length;
  const processingProjects = projects.filter((p) => p.status === 'processing').length;

  return (
    <div className={styles.container}>
      <div className={styles.glow} />

      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.brandIcon}>
            <Sparkles size={18} />
          </div>
          <span className={styles.brandName}>
            Reel<span className={styles.brandAccent}>Forge</span>
          </span>
        </div>

        <nav className={styles.nav}>
          <span className={`${styles.navItem} ${styles.navItemActive}`}>
            <Film size={18} />
            Studio
          </span>
        </nav>

        <div className={styles.sidebarFooter}>
          <div className={styles.userBox}>
            <div className={styles.avatar}>
              {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
            </div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>{user?.name || 'User'}</span>
              <span className={styles.userEmail}>{user?.email || ''}</span>
            </div>
          </div>
          <button className={styles.logoutBtn} onClick={logoutHandler}>
            <LogOut size={16} />
            Log out
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <div>
            <h1 className={styles.pageTitle}>Create a video with AI</h1>
            <p className={styles.pageSubtitle}>
              Write a short idea. ReelForge expands it and generates the video.
            </p>
          </div>
          <button
            className={styles.refreshBtn}
            onClick={fetchProjects}
            disabled={isLoadingProjects}
            title="Refresh projects"
          >
            <RefreshCw size={16} className={isLoadingProjects ? styles.spin : ''} />
          </button>
        </header>

        <section className={styles.statsRow}>
          <div className={styles.statCard}>
            <FolderOpen size={20} className={styles.statIcon} />
            <div>
              <span className={styles.statValue}>{totalProjects}</span>
              <span className={styles.statLabel}>Total projects</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <CheckCircle2 size={20} className={styles.statIconGreen} />
            <div>
              <span className={styles.statValue}>{completedProjects}</span>
              <span className={styles.statLabel}>Completed videos</span>
            </div>
          </div>
          <div className={styles.statCard}>
            <Clock size={20} className={styles.statIconAmber} />
            <div>
              <span className={styles.statValue}>{processingProjects}</span>
              <span className={styles.statLabel}>Processing</span>
            </div>
          </div>
        </section>

        <section className={styles.createCard}>
          <h2 className={styles.sectionTitle}>
            <Sparkles size={18} />
            New video
          </h2>

          {formError && <div className={styles.errorBanner}>{formError}</div>}
          {successMessage && (
            <div className={styles.successBanner}>{successMessage}</div>
          )}

          <form onSubmit={createProjectHandler} className={styles.form}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="project-title">
                Title
              </label>
              <input
                id="project-title"
                type="text"
                className={styles.input}
                placeholder="Football highlights reel"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isCreating}
                required
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="project-prompt">
                Your idea
              </label>
              <textarea
                id="project-prompt"
                className={styles.textarea}
                placeholder="Create a video about football..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={4}
                disabled={isCreating}
                required
              />
              <span className={styles.hint}>
                A short idea is enough. The AI writes the full video prompt.
              </span>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="project-description">
                Notes <span className={styles.optional}>(optional)</span>
              </label>
              <input
                id="project-description"
                type="text"
                className={styles.input}
                placeholder="For YouTube Shorts, 15 seconds, energetic"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isCreating}
              />
            </div>

            <button
              type="submit"
              className={styles.primaryBtn}
              disabled={isCreating}
            >
              {isCreating ? (
                <>
                  <Loader2 size={18} className={styles.spin} />
                  Generating video...
                </>
              ) : (
                <>
                  <Play size={18} />
                  Create &amp; generate video
                </>
              )}
            </button>
          </form>
        </section>

        <section className={styles.projectsSection}>
          <h2 className={styles.sectionTitle}>My projects</h2>

          {listError && <div className={styles.errorBanner}>{listError}</div>}

          {isLoadingProjects ? (
            <div className={styles.emptyBox}>
              <Loader2 size={22} className={styles.spin} />
              <span>Loading projects...</span>
            </div>
          ) : projects.length === 0 ? (
            <div className={styles.emptyBox}>
              <Film size={26} />
              <span>No projects yet. Create your first video above.</span>
            </div>
          ) : (
            <div className={styles.projectGrid}>
              {projects.map((project) => {
                const isBusy = busyProjectId === project._id;
                const canGenerate =
                  project.status === 'draft' || project.status === 'failed';

                return (
                  <article key={project._id} className={styles.projectCard}>
                    <div className={styles.cardHeader}>
                      <h3 className={styles.projectTitle}>{project.title}</h3>
                      <span
                        className={`${styles.badge} ${
                          project.status === 'completed'
                            ? styles.badgeGreen
                            : project.status === 'processing'
                              ? styles.badgeAmber
                              : project.status === 'failed'
                                ? styles.badgeRed
                                : styles.badgeGray
                        }`}
                      >
                        {STATUS_LABELS[project.status] || project.status}
                      </span>
                    </div>

                    <p className={styles.projectPrompt}>{project.prompt}</p>

                    {project.description && (
                      <p className={styles.projectDesc}>{project.description}</p>
                    )}

                    <div className={styles.cardMeta}>
                      <span>{formatDate(project.createdAt)}</span>
                      {project.duration > 0 && (
                        <span>{project.duration}s</span>
                      )}
                    </div>

                    {project.video?.url && (
                      <a
                        href={project.video.url}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.videoLink}
                      >
                        <Play size={14} />
                        Open video
                      </a>
                    )}

                    <div className={styles.cardActions}>
                      {canGenerate && (
                        <button
                          className={styles.smallBtn}
                          onClick={() => generateAgainHandler(project._id)}
                          disabled={isBusy}
                        >
                          {isBusy ? (
                            <Loader2 size={14} className={styles.spin} />
                          ) : (
                            <Sparkles size={14} />
                          )}
                          Generate
                        </button>
                      )}
                      <button
                        className={styles.deleteBtn}
                        onClick={() => deleteHandler(project._id)}
                        disabled={isBusy}
                        title="Delete project"
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
