import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Store,
  FileText,
  Link2,
  Palette,
  Menu as MenuIcon,
  FileSpreadsheet,
  Inbox,
  Settings,
  ExternalLink,
  LogOut
} from 'lucide-react';
import { api } from './api.js';
import PinLock from './components/PinLock.jsx';
import OverviewTab from './components/OverviewTab.jsx';
import StoresTab from './components/StoresTab.jsx';
import ArticlesTab from './components/ArticlesTab.jsx';
import AffiliateLinksTab from './components/AffiliateLinksTab.jsx';
import HomepageDesignTab from './components/HomepageDesignTab.jsx';
import MenusTab from './components/MenusTab.jsx';
import PagesTab from './components/PagesTab.jsx';
import InboxMediaTab from './components/InboxMediaTab.jsx';
import SettingsTab from './components/SettingsTab.jsx';

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [toast, setToast] = useState(null);

  const [overview, setOverview] = useState(null);
  const [stores, setStores] = useState([]);
  const [articles, setArticles] = useState([]);
  const [links, setLinks] = useState([]);
  const [clicks, setClicks] = useState([]);
  const [pages, setPages] = useState([]);
  const [settings, setSettings] = useState({ site: {}, navItems: [], footerLinks: [] });
  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [comments, setComments] = useState([]);
  const [media, setMedia] = useState([]);

  // Quick-action triggers from Overview or Stores
  const [triggerNewStore, setTriggerNewStore] = useState(false);
  const [triggerNewLink, setTriggerNewLink] = useState(false);
  const [articleDraftPreset, setArticleDraftPreset] = useState(null);

  const notify = useCallback((message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3400);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [
        ov,
        st,
        ar,
        lk,
        cl,
        pg,
        cfg,
        msg,
        sub,
        cmt,
        med
      ] = await Promise.all([
        api.getOverview(),
        api.getStores(),
        api.getArticles(),
        api.getLinks(),
        api.getClicks(),
        api.getPages(),
        api.getSettings(),
        api.getMessages(),
        api.getSubscribers(),
        api.getComments(),
        api.getMedia()
      ]);
      setOverview(ov);
      setStores(st);
      setArticles(ar);
      setLinks(lk);
      setClicks(cl);
      setPages(pg);
      setSettings(cfg);
      setMessages(msg);
      setSubscribers(sub);
      setComments(cmt);
      setMedia(med);
    } catch (err) {
      if (err.status === 401) {
        setAuthenticated(false);
      } else {
        notify(err.message || 'Failed to load dashboard data', true);
      }
    }
  }, [notify]);

  useEffect(() => {
    api.getSession()
      .then((res) => {
        setAuthenticated(Boolean(res.authenticated));
        setAuthChecked(true);
      })
      .catch(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadAll();
    }
  }, [authenticated, loadAll]);

  async function handleLogout() {
    await api.logout();
    setAuthenticated(false);
  }

  function handleQuickCreateReview(store) {
    setArticleDraftPreset({
      title: `${store.name} review: what to know before you order`,
      slug: `${store.slug}-review`,
      type: 'review',
      store_id: store.id,
      card_color: store.color,
      card_label: store.name,
      excerpt: `Prices, shipping, returns and support for ${store.name}, plus who should shop here.`,
      rating: store.rating,
      prosText: (store.pros || []).join('\n'),
      consText: (store.cons || []).join('\n'),
      content: `## Is ${store.name} worth ordering from?\n\nShare your experience with pricing, shipping times, and return rules at ${store.name}.\n\n[[cta:${store.affiliate_slug || store.slug}]]\n\n### Who should shop here?\n\n${store.best_for || ''}`
    });
    setActiveTab('articles');
  }

  if (!authChecked) {
    return (
      <div className="pin-screen">
        <div className="pin-card" style={{ padding: 40 }}>Checking session...</div>
      </div>
    );
  }

  if (!authenticated) {
    return <PinLock onSuccess={() => setAuthenticated(true)} />;
  }

  const unreadCount = messages.filter((m) => !m.is_read).length + comments.filter((c) => c.status === 'pending').length;

  const navButtons = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'stores', label: 'Stores', icon: Store, badge: stores.length },
    { id: 'articles', label: 'Blogs & Reviews', icon: FileText, badge: articles.length },
    { id: 'links', label: 'Affiliate Links', icon: Link2, badge: links.length },
    { id: 'design', label: 'Homepage & Design', icon: Palette },
    { id: 'menus', label: 'Header & Footer Menus', icon: MenuIcon },
    { id: 'pages', label: 'Pages', icon: FileSpreadsheet, badge: pages.length },
    { id: 'inbox', label: 'Inbox & Media', icon: Inbox, badge: unreadCount || null },
    { id: 'settings', label: 'SEO & PIN Security', icon: Settings }
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-title">LoopBuy Admin</div>
          <div className="sidebar-brand-sub">Hidden Control Console</div>
        </div>

        <nav className="sidebar-nav">
          {navButtons.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-btn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <span className="sidebar-btn-left">
                  <Icon size={16} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== null && (
                  <span className="sidebar-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <a className="sidebar-link-btn" href="/" target="_blank" rel="noreferrer">
            <ExternalLink size={15} /> Open Live Blog
          </a>
          <button type="button" className="sidebar-link-btn" onClick={handleLogout}>
            <LogOut size={15} /> Lock Console
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {activeTab === 'overview' && (
          <OverviewTab
            overview={overview}
            onNavigate={setActiveTab}
            onNewStore={() => { setActiveTab('stores'); setTriggerNewStore(true); }}
            onNewArticle={() => { setActiveTab('articles'); setArticleDraftPreset({ type: 'blog', card_label: 'Blog post', card_color: '#112847' }); }}
            onNewLink={() => { setActiveTab('links'); setTriggerNewLink(true); }}
          />
        )}

        {activeTab === 'stores' && (
          <StoresTab
            stores={stores}
            onReload={loadAll}
            notify={notify}
            onQuickCreateReview={handleQuickCreateReview}
            triggerNew={triggerNewStore}
            clearTrigger={() => setTriggerNewStore(false)}
          />
        )}

        {activeTab === 'articles' && (
          <ArticlesTab
            articles={articles}
            stores={stores}
            links={links}
            onReload={loadAll}
            notify={notify}
            draftPreset={articleDraftPreset}
            clearDraftPreset={() => setArticleDraftPreset(null)}
          />
        )}

        {activeTab === 'links' && (
          <AffiliateLinksTab
            links={links}
            stores={stores}
            clicks={clicks}
            onReload={loadAll}
            notify={notify}
            triggerNew={triggerNewLink}
            clearTrigger={() => setTriggerNewLink(false)}
          />
        )}

        {activeTab === 'design' && (
          <HomepageDesignTab
            siteSettings={settings.site}
            articles={articles}
            onReload={loadAll}
            notify={notify}
          />
        )}

        {activeTab === 'menus' && (
          <MenusTab
            navItems={settings.navItems}
            footerLinks={settings.footerLinks}
            onReload={loadAll}
            notify={notify}
          />
        )}

        {activeTab === 'pages' && (
          <PagesTab
            pages={pages}
            onReload={loadAll}
            notify={notify}
          />
        )}

        {activeTab === 'inbox' && (
          <InboxMediaTab
            messages={messages}
            subscribers={subscribers}
            comments={comments}
            media={media}
            onReload={loadAll}
            notify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            siteSettings={settings.site}
            onReload={loadAll}
            notify={notify}
            onLogout={handleLogout}
          />
        )}
      </main>

      {toast && (
        <div className={`toast ${toast.isError ? 'error' : ''}`}>
          {toast.message}
        </div>
      )}
    </div>
  );
}
