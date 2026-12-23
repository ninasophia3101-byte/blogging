import React, { useState, useEffect } from 'react';
import { Save, ExternalLink } from 'lucide-react';
import { api } from '../api.js';

export default function HomepageDesignTab({ siteSettings, articles, onReload, notify }) {
  const [form, setForm] = useState(siteSettings || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(siteSettings || {});
  }, [siteSettings]);

  function setField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.saveSiteSettings(form);
      notify('Homepage, Hero, Header & Footer settings saved!');
      await onReload();
    } catch (err) {
      notify(err.message, true);
    } finally {
      setSaving(false);
    }
  }

  const publishedArticles = (articles || []).filter((a) => a.status === 'published');

  return (
    <form onSubmit={handleSave}>
      <div className="topbar">
        <div>
          <h1>Homepage, Hero &amp; Design</h1>
          <p>Customize every visual block, headline, color, disclosure bar, section limit, and footer notice.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <a className="btn btn-outline" href="/" target="_blank" rel="noreferrer">
            <ExternalLink size={15} /> View Live Home
          </a>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save All Changes'}
          </button>
        </div>
      </div>

      {/* Top Disclosure Bar */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">1. Top Affiliate Disclosure Bar</h2>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={Boolean(form.disclosureEnabled)}
              onChange={(e) => setField('disclosureEnabled', e.target.checked)}
            />
            Show top bar
          </label>
        </div>
        <div className="field">
          <label>Disclosure Text</label>
          <input
            className="input"
            value={form.disclosureText || ''}
            onChange={(e) => setField('disclosureText', e.target.value)}
          />
        </div>
        <div className="two-col">
          <div className="field">
            <label>Bar Background Color</label>
            <div className="color-row">
              <input
                type="color"
                className="color-picker"
                value={form.disclosureBg || '#0d2440'}
                onChange={(e) => setField('disclosureBg', e.target.value)}
              />
              <input
                className="input"
                style={{ width: 130 }}
                value={form.disclosureBg || '#0d2440'}
                onChange={(e) => setField('disclosureBg', e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label>Text Color</label>
            <div className="color-row">
              <input
                type="color"
                className="color-picker"
                value={form.disclosureTextColor || '#f8fafc'}
                onChange={(e) => setField('disclosureTextColor', e.target.value)}
              />
              <input
                className="input"
                style={{ width: 130 }}
                value={form.disclosureTextColor || '#f8fafc'}
                onChange={(e) => setField('disclosureTextColor', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Header & Brand */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">2. Brand Logo, Colors &amp; Header Search</h2>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={Boolean(form.searchEnabled)}
              onChange={(e) => setField('searchEnabled', e.target.checked)}
            />
            Show search box
          </label>
        </div>
        <div className="two-col">
          <div className="field">
            <label>Site Background Color (Dark Canvas)</label>
            <div className="color-row">
              <input
                type="color"
                className="color-picker"
                value={form.pageBg || '#090e1a'}
                onChange={(e) => setField('pageBg', e.target.value)}
              />
              <input
                className="input"
                style={{ width: 130 }}
                value={form.pageBg || '#090e1a'}
                onChange={(e) => setField('pageBg', e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label>Article &amp; Card Surface Color</label>
            <div className="color-row">
              <input
                type="color"
                className="color-picker"
                value={form.cardBg || '#111a2e'}
                onChange={(e) => setField('cardBg', e.target.value)}
              />
              <input
                className="input"
                style={{ width: 130 }}
                value={form.cardBg || '#111a2e'}
                onChange={(e) => setField('cardBg', e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="three-col">
          <div className="field">
            <label>Brand Word 1 (Bold)</label>
            <input
              className="input"
              value={form.brandPrimary || ''}
              onChange={(e) => setField('brandPrimary', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Brand Word 2 (Regular)</label>
            <input
              className="input"
              value={form.brandSecondary || ''}
              onChange={(e) => setField('brandSecondary', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Search Placeholder</label>
            <input
              className="input"
              value={form.searchPlaceholder || ''}
              onChange={(e) => setField('searchPlaceholder', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Hero Banner & Featured Card */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">3. Hero Banner &amp; Featured Comparison Box</h2>
        </div>
        <div className="two-col">
          <div className="field">
            <label>Hero Headline</label>
            <input
              className="input"
              value={form.heroHeadline || ''}
              onChange={(e) => setField('heroHeadline', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Hero Background Color</label>
            <div className="color-row">
              <input
                type="color"
                className="color-picker"
                value={form.heroBg || '#0d2440'}
                onChange={(e) => setField('heroBg', e.target.value)}
              />
              <input
                className="input"
                style={{ width: 130 }}
                value={form.heroBg || '#0d2440'}
                onChange={(e) => setField('heroBg', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="field">
          <label>Hero Subtitle</label>
          <textarea
            rows={2}
            className="textarea"
            value={form.heroSubtitle || ''}
            onChange={(e) => setField('heroSubtitle', e.target.value)}
          />
        </div>

        <div className="two-col">
          <div className="field">
            <label>Hero CTA Button Text</label>
            <input
              className="input"
              value={form.heroCtaText || ''}
              onChange={(e) => setField('heroCtaText', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Hero CTA Button Link</label>
            <input
              className="input"
              value={form.heroCtaUrl || ''}
              onChange={(e) => setField('heroCtaUrl', e.target.value)}
            />
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label>CTA Button Background Color</label>
            <div className="color-row">
              <input
                type="color"
                className="color-picker"
                value={form.heroCtaBg || '#eab308'}
                onChange={(e) => setField('heroCtaBg', e.target.value)}
              />
              <input
                className="input"
                style={{ width: 130 }}
                value={form.heroCtaBg || '#eab308'}
                onChange={(e) => setField('heroCtaBg', e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label>CTA Button Text Color</label>
            <div className="color-row">
              <input
                type="color"
                className="color-picker"
                value={form.heroCtaColor || '#0d2440'}
                onChange={(e) => setField('heroCtaColor', e.target.value)}
              />
              <input
                className="input"
                style={{ width: 130 }}
                value={form.heroCtaColor || '#0d2440'}
                onChange={(e) => setField('heroCtaColor', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="panel" style={{ background: 'var(--subpanel)', marginTop: 12, marginBottom: 0 }}>
          <div className="panel-header" style={{ marginBottom: 12 }}>
            <strong style={{ fontSize: 14.5 }}>Featured Comparison Card inside Hero</strong>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={Boolean(form.heroFeaturedEnabled)}
                onChange={(e) => setField('heroFeaturedEnabled', e.target.checked)}
              />
              Show Featured Box
            </label>
          </div>
          <div className="three-col">
            <div className="field">
              <label>Eyebrow Label</label>
              <input
                className="input"
                value={form.heroFeaturedEyebrow || ''}
                onChange={(e) => setField('heroFeaturedEyebrow', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Featured Article</label>
              <select
                className="select"
                value={form.heroFeaturedArticleId || ''}
                onChange={(e) => setField('heroFeaturedArticleId', e.target.value ? Number(e.target.value) : null)}
              >
                <option value="">Auto-select Featured</option>
                {publishedArticles.map((a) => (
                  <option key={a.id} value={a.id}>{a.title} ({a.type})</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Top Accent Stripe Color</label>
              <div className="color-row">
                <input
                  type="color"
                  className="color-picker"
                  value={form.heroFeaturedAccentColor || '#f59e0b'}
                  onChange={(e) => setField('heroFeaturedAccentColor', e.target.value)}
                />
                <input
                  className="input"
                  style={{ width: 110 }}
                  value={form.heroFeaturedAccentColor || '#f59e0b'}
                  onChange={(e) => setField('heroFeaturedAccentColor', e.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="three-col">
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Featured Card Background</label>
              <div className="color-row">
                <input
                  type="color"
                  className="color-picker"
                  value={form.heroFeaturedBg || '#14223b'}
                  onChange={(e) => setField('heroFeaturedBg', e.target.value)}
                />
                <input
                  className="input"
                  style={{ width: 110 }}
                  value={form.heroFeaturedBg || '#14223b'}
                  onChange={(e) => setField('heroFeaturedBg', e.target.value)}
                />
              </div>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Title Override (optional)</label>
              <input
                className="input"
                value={form.heroFeaturedTitleOverride || ''}
                onChange={(e) => setField('heroFeaturedTitleOverride', e.target.value)}
                placeholder="Uses selected article title if empty"
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Excerpt Override (optional)</label>
              <input
                className="input"
                value={form.heroFeaturedExcerptOverride || ''}
                onChange={(e) => setField('heroFeaturedExcerptOverride', e.target.value)}
                placeholder="Uses selected article excerpt if empty"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Homepage Sections */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">4. Homepage Content Sections</h2>
        </div>
        <div className="two-col">
          <div className="field">
            <label>Reviews Section Heading</label>
            <input
              className="input"
              value={form.latestReviewsTitle || ''}
              onChange={(e) => setField('latestReviewsTitle', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Max Reviews on Home</label>
            <input
              type="number"
              min="1"
              max="24"
              className="input"
              value={form.latestReviewsLimit ?? 8}
              onChange={(e) => setField('latestReviewsLimit', Number(e.target.value))}
            />
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label>Buying Guides Section Heading</label>
            <input
              className="input"
              value={form.buyingGuidesTitle || ''}
              onChange={(e) => setField('buyingGuidesTitle', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Max Guides on Home</label>
            <input
              type="number"
              min="1"
              max="24"
              className="input"
              value={form.buyingGuidesLimit ?? 6}
              onChange={(e) => setField('buyingGuidesLimit', Number(e.target.value))}
            />
          </div>
        </div>

        <div className="two-col">
          <div className="field">
            <label className="checkbox-row" style={{ marginBottom: 8 }}>
              <input
                type="checkbox"
                checked={Boolean(form.showComparisonsSection)}
                onChange={(e) => setField('showComparisonsSection', e.target.checked)}
              />
              Show dedicated Comparisons grid on Home
            </label>
            <input
              className="input"
              value={form.comparisonsSectionTitle || ''}
              onChange={(e) => setField('comparisonsSectionTitle', e.target.value)}
              placeholder="Store comparisons"
            />
          </div>
          <div className="field">
            <label className="checkbox-row" style={{ marginBottom: 8 }}>
              <input
                type="checkbox"
                checked={form.showBlogSection !== false}
                onChange={(e) => setField('showBlogSection', e.target.checked)}
              />
              Show Blog Posts grid on Home (when blog posts exist)
            </label>
            <input
              className="input"
              value={form.blogSectionTitle || ''}
              onChange={(e) => setField('blogSectionTitle', e.target.value)}
              placeholder="Latest articles & deals"
            />
          </div>
        </div>
      </div>

      {/* Footer & Newsletter */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">5. Footer, Amazon Notice &amp; Newsletter</h2>
        </div>
        <div className="two-col">
          <div className="field">
            <label>Footer Brand Name</label>
            <input
              className="input"
              value={form.footerBrandName || ''}
              onChange={(e) => setField('footerBrandName', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Footer Background Color</label>
            <div className="color-row">
              <input
                type="color"
                className="color-picker"
                value={form.footerBg || '#0d2440'}
                onChange={(e) => setField('footerBg', e.target.value)}
              />
              <input
                className="input"
                style={{ width: 130 }}
                value={form.footerBg || '#0d2440'}
                onChange={(e) => setField('footerBg', e.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="field">
          <label>Footer Affiliate Notice</label>
          <input
            className="input"
            value={form.footerNotice || ''}
            onChange={(e) => setField('footerNotice', e.target.value)}
            placeholder="As an Amazon Associate I earn from qualifying purchases."
          />
        </div>

        <div className="panel" style={{ background: 'var(--subpanel)', marginBottom: 0 }}>
          <div className="panel-header" style={{ marginBottom: 12 }}>
            <strong style={{ fontSize: 14.5 }}>Homepage Newsletter Signup Box</strong>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={Boolean(form.newsletterEnabled)}
                onChange={(e) => setField('newsletterEnabled', e.target.checked)}
              />
              Enable Newsletter Box
            </label>
          </div>
          <div className="two-col">
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Newsletter Title</label>
              <input
                className="input"
                value={form.newsletterTitle || ''}
                onChange={(e) => setField('newsletterTitle', e.target.value)}
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Newsletter Subtitle</label>
              <input
                className="input"
                value={form.newsletterSubtitle || ''}
                onChange={(e) => setField('newsletterSubtitle', e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Save size={15} /> {saving ? 'Saving...' : 'Save All Changes'}
        </button>
      </div>
    </form>
  );
}
