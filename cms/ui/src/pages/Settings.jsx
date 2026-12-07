import { useState } from 'react';
import { api, useApi } from '../api';
import { ErrorMsg, Field, Loading, PageHead } from '../components';

function ImageField({ name, label, hint, current, accept = 'image/jpeg,image/png,image/webp' }) {
  return (
    <fieldset className="full file-field">
      <legend>{label}</legend>
      {current
        ? (
          <div className="row">
            <img className="setting-img" src={`/uploads/${current}`} alt="" />
            <label className="check"><input type="checkbox" name={`remove_${name}`} value="1" /> Remove</label>
          </div>
        )
        : <p className="muted">No image uploaded.</p>}
      <input type="file" name={name} accept={accept} />
      <small className="muted">{hint}</small>
    </fieldset>
  );
}

export default function Settings() {
  const { data, error, reload } = useApi('/settings');
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState(0);
  if (error) return <ErrorMsg error={error} />;
  if (!data) return <Loading />;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setMsg(null);
    try {
      await api('/settings', { method: 'PUT', body: new FormData(e.target) });
      setMsg({ ok: true, text: 'Settings saved.' });
      reload(); setVersion((v) => v + 1);
    } catch (err) { setMsg({ ok: false, text: err.message }); }
    setSaving(false);
  };

  return (
    <>
      <PageHead title="Site settings" />
      <form className="panel form" onSubmit={submit} key={version}>
        <h2 className="full">Top banner</h2>
        <Field f={{ name: 'site_title', label: 'Site title', required: true }} value={data.site_title} />
        <Field f={{ name: 'site_description', label: 'Site description', type: 'textarea', rows: 2, hint: 'Shown under the title in the banner.' }} value={data.site_description} />
        <ImageField name="logo" label="Logo" current={data.logo} accept="image/jpeg,image/png,image/webp,image/svg+xml"
          hint="Square works best (e.g. 200×200). JPG, PNG, WebP or SVG." />
        <ImageField name="banner_image" label="Publisher building image" current={data.banner_image}
          hint="Shown on the right of the banner. Landscape, e.g. 900×400." />

        <h2 className="full">Home page</h2>
        <ImageField name="cover_image" label="Journal cover image" current={data.cover_image}
          hint="Landscape works best, e.g. 1200×800. If empty, the latest issue cover is used." />
        <Field f={{ name: 'cover_caption', label: 'Cover caption', type: 'textarea', rows: 2,
          hint: 'Shown over the bottom of the cover image. First line bold, e.g. "7 Journals in English" / "Published Annually". Empty = "<n> Journals".' }} value={data.cover_caption} />
        <Field f={{ name: 'reviewers_count', label: 'Number of reviewers', type: 'number', half: true,
          hint: 'Articles and authors are counted automatically.' }} value={data.reviewers_count} />

        <h2 className="full">Publisher (footer)</h2>
        <Field f={{ name: 'publisher_name', label: 'Publisher name' }} value={data.publisher_name} />
        <Field f={{ name: 'publisher_address', label: 'Address', type: 'textarea', rows: 3 }} value={data.publisher_address} />
        <Field f={{ name: 'publisher_email', label: 'Email', type: 'email', half: true }} value={data.publisher_email} />
        <Field f={{ name: 'submission_email', label: 'Submission email', type: 'email', half: true }} value={data.submission_email} />

        <Field f={{ name: 'copyright_text', label: 'Copyright line', hint: 'Bottom bar of every page. Empty = "© <year> <publisher>. All rights reserved."' }} value={data.copyright_text} />

        <div className="full actions">
          <button className="btn" disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button>
          {msg && <span className={msg.ok ? 'ok-text' : 'error'}>{msg.text}</span>}
        </div>
      </form>
    </>
  );
}
