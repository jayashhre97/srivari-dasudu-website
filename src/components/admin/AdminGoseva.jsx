import React, { useState, useEffect } from 'react';
import AdminMediaField from './AdminMediaField';
import AdminImageField from './AdminImageField';
import AdminBilingualField from './AdminBilingualField';
import { detectMediaKind } from '../../utils/mediaType';
import { GO_PRODUCTS, GOSEVA_ACTIVITIES, GOSEVA_GALLERY } from '../../data/gosevaData';
import { DEFAULT_GOSEVA_HERO, GOSEVA_HERO_STORAGE_KEY } from '../goseva/GosevaHero';
import {
  getGosevaProducts,
  saveGosevaProduct,
  deleteGosevaProduct,
  getGosevaActivities,
  saveGosevaActivity,
  deleteGosevaActivity,
  getGosevaGallery,
  saveGosevaGalleryItem,
  deleteGosevaGalleryItem,
  getGosevaHeroFromCloud,
  saveGosevaHeroToCloud
} from '../../utils/adminDataService';

export const GOSEVA_GALLERY_STORAGE_KEY = 'srivari_goseva_gallery';

export default function AdminGoseva() {
  const [subTab, setSubTab] = useState('products');

  const getInitialProducts = () => {
    try {
      const local = localStorage.getItem('srivari_goseva_products');
      return local ? JSON.parse(local) : GO_PRODUCTS;
    } catch (e) {
      return GO_PRODUCTS;
    }
  };

  const getInitialActivities = () => {
    try {
      const local = localStorage.getItem('srivari_goseva_activities');
      return local ? JSON.parse(local) : GOSEVA_ACTIVITIES;
    } catch (e) {
      return GOSEVA_ACTIVITIES;
    }
  };

  const getInitialGallery = () => {
    try {
      const local = localStorage.getItem(GOSEVA_GALLERY_STORAGE_KEY);
      return local ? JSON.parse(local) : GOSEVA_GALLERY;
    } catch (e) {
      return GOSEVA_GALLERY;
    }
  };

  const getInitialHero = () => {
    try {
      const local = localStorage.getItem(GOSEVA_HERO_STORAGE_KEY);
      return local ? { ...DEFAULT_GOSEVA_HERO, ...JSON.parse(local) } : DEFAULT_GOSEVA_HERO;
    } catch (e) {
      return DEFAULT_GOSEVA_HERO;
    }
  };

  const [products, setProducts] = useState(getInitialProducts);
  const [activities, setActivities] = useState(getInitialActivities);
  const [gallery, setGallery] = useState(getInitialGallery);
  const [heroForm, setHeroForm] = useState(getInitialHero);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingActivity, setEditingActivity] = useState(null);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const prodData = await getGosevaProducts();
      if (prodData && prodData.length > 0) {
        setProducts(prodData);
        localStorage.setItem('srivari_goseva_products', JSON.stringify(prodData));
      }

      const actData = await getGosevaActivities();
      if (actData && actData.length > 0) {
        setActivities(actData);
        localStorage.setItem('srivari_goseva_activities', JSON.stringify(actData));
      }

      const galData = await getGosevaGallery();
      if (galData && galData.length > 0) {
        setGallery(galData);
        localStorage.setItem(GOSEVA_GALLERY_STORAGE_KEY, JSON.stringify(galData));
      }

      const heroData = await getGosevaHeroFromCloud();
      if (heroData && typeof heroData === 'object') {
        const mergedHero = { ...DEFAULT_GOSEVA_HERO, ...heroData };
        setHeroForm(mergedHero);
        localStorage.setItem(GOSEVA_HERO_STORAGE_KEY, JSON.stringify(mergedHero));
      }
    } catch (e) {}
  };

  const handleSaveHero = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving Hero Banner...');
    localStorage.setItem(GOSEVA_HERO_STORAGE_KEY, JSON.stringify(heroForm));
    window.dispatchEvent(new Event('srivari-goseva-hero-updated'));
    try {
      await saveGosevaHeroToCloud(heroForm);
    } catch (err) {}
    setStatusMsg('Hero Banner saved!');
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleResetHero = async () => {
    if (!window.confirm('Reset Gouseva Hero Banner to default?')) return;
    setHeroForm(DEFAULT_GOSEVA_HERO);
    localStorage.setItem(GOSEVA_HERO_STORAGE_KEY, JSON.stringify(DEFAULT_GOSEVA_HERO));
    window.dispatchEvent(new Event('srivari-goseva-hero-updated'));
    try {
      await saveGosevaHeroToCloud(DEFAULT_GOSEVA_HERO);
    } catch (err) {}
    setStatusMsg('Hero Banner reset to default.');
    setTimeout(() => setStatusMsg(''), 3000);
  };

  // Product save
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving product...');
    let updated;
    if (products.some((p) => p.id === editingProduct.id)) {
      updated = products.map((p) => (p.id === editingProduct.id ? editingProduct : p));
    } else {
      updated = [...products, editingProduct];
    }
    setProducts(updated);
    localStorage.setItem('srivari_goseva_products', JSON.stringify(updated));
    window.dispatchEvent(new Event('goseva-products-updated'));

    try {
      await saveGosevaProduct(editingProduct.id, editingProduct);
    } catch (err) {}

    setStatusMsg('Product saved!');
    setEditingProduct(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleToggleStock = async (product) => {
    const nextInStock = product.inStock === false;
    const updatedProduct = { ...product, inStock: nextInStock };
    const updated = products.map((p) => (p.id === product.id ? updatedProduct : p));
    setProducts(updated);
    localStorage.setItem('srivari_goseva_products', JSON.stringify(updated));
    window.dispatchEvent(new Event('goseva-products-updated'));
    setStatusMsg(nextInStock ? 'Marked In Stock!' : 'Marked Out of Stock!');
    setTimeout(() => setStatusMsg(''), 2000);
    try {
      await saveGosevaProduct(product.id, updatedProduct);
    } catch (err) {}
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    localStorage.setItem('srivari_goseva_products', JSON.stringify(updated));
    window.dispatchEvent(new Event('goseva-products-updated'));
    try {
      await deleteGosevaProduct(id);
    } catch (e) {}
  };

  // Activity save
  const handleSaveActivity = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving activity...');
    let updated;
    if (activities.some((a) => a.id === editingActivity.id)) {
      updated = activities.map((a) => (a.id === editingActivity.id ? editingActivity : a));
    } else {
      updated = [...activities, editingActivity];
    }
    setActivities(updated);
    localStorage.setItem('srivari_goseva_activities', JSON.stringify(updated));
    window.dispatchEvent(new Event('goseva-activities-updated'));

    try {
      await saveGosevaActivity(editingActivity.id, editingActivity);
    } catch (err) {}

    setStatusMsg('Activity saved!');
    setEditingActivity(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDeleteActivity = async (id) => {
    if (!window.confirm('Delete this activity?')) return;
    const updated = activities.filter((a) => a.id !== id);
    setActivities(updated);
    localStorage.setItem('srivari_goseva_activities', JSON.stringify(updated));
    window.dispatchEvent(new Event('goseva-activities-updated'));
    try {
      await deleteGosevaActivity(id);
    } catch (e) {}
  };

  // Gallery item save/delete
  const handleSavePhoto = async (e) => {
    e.preventDefault();
    setStatusMsg('Saving photo...');
    const exists = gallery.some((g) => g.id === editingPhoto.id);
    const updated = exists
      ? gallery.map((g) => (g.id === editingPhoto.id ? editingPhoto : g))
      : [editingPhoto, ...gallery];

    setGallery(updated);
    localStorage.setItem(GOSEVA_GALLERY_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('goseva-gallery-updated'));

    try {
      await saveGosevaGalleryItem(editingPhoto.id, editingPhoto);
    } catch (err) {}

    setStatusMsg('Photo saved!');
    setEditingPhoto(null);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleDeletePhoto = async (id) => {
    if (!window.confirm('Delete this photo from Moments of Devotion?')) return;
    const updated = gallery.filter((g) => g.id !== id);
    setGallery(updated);
    localStorage.setItem(GOSEVA_GALLERY_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event('goseva-gallery-updated'));
    try {
      await deleteGosevaGalleryItem(id);
    } catch (e) {}
  };

  if (loading) return <div>Loading Gouseva Admin...</div>;

  return (
    <div className="admin-section-container">
      {statusMsg && <div className="admin-status-badge">{statusMsg}</div>}

      <div className="admin-tabs-bar" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button
          className={`admin-btn ${subTab === 'products' ? 'admin-btn-primary' : 'admin-btn-outline'}`}
          onClick={() => { setSubTab('products'); setEditingProduct(null); setEditingActivity(null); setEditingPhoto(null); }}
        >
          Go Products ({products.length})
        </button>
        <button
          className={`admin-btn ${subTab === 'activities' ? 'admin-btn-primary' : 'admin-btn-outline'}`}
          onClick={() => { setSubTab('activities'); setEditingProduct(null); setEditingActivity(null); setEditingPhoto(null); }}
        >
          Gouseva Activities ({activities.length})
        </button>
        <button
          className={`admin-btn ${subTab === 'gallery' ? 'admin-btn-primary' : 'admin-btn-outline'}`}
          onClick={() => { setSubTab('gallery'); setEditingProduct(null); setEditingActivity(null); setEditingPhoto(null); }}
        >
          Moments of Devotion ({gallery.length})
        </button>
        <button
          className={`admin-btn ${subTab === 'hero' ? 'admin-btn-primary' : 'admin-btn-outline'}`}
          onClick={() => { setSubTab('hero'); setEditingProduct(null); setEditingActivity(null); setEditingPhoto(null); }}
        >
          Hero Banner
        </button>
      </div>

      {/* HERO BANNER TAB */}
      {subTab === 'hero' && (
        <form onSubmit={handleSaveHero} className="admin-form-card">
          <h3>Edit Gouseva Hero Banner</h3>

          <AdminImageField
            label="Hero Banner Background Image"
            value={heroForm.image || ''}
            onChange={(url) => setHeroForm((prev) => ({ ...prev, image: url }))}
            folder="goseva"
            defaultAspect="16:9"
            required
            placeholder="/images/kamadhenu-bg.jpg"
          />

          <AdminBilingualField
            labelEn="Hero Heading (English):"
            labelTe="Hero Heading (Telugu):"
            valueEn={heroForm.headingEn || ''}
            valueTe={heroForm.headingTe || ''}
            onChangeEn={(v) => setHeroForm((prev) => ({ ...prev, headingEn: v }))}
            onChangeTe={(v) => setHeroForm((prev) => ({ ...prev, headingTe: v }))}
            requiredEn
            requiredTe
          />

          <AdminBilingualField
            labelEn="Hero Subtitle / Description (English):"
            labelTe="Hero Subtitle / Description (Telugu):"
            valueEn={heroForm.textEn || ''}
            valueTe={heroForm.textTe || ''}
            onChangeEn={(v) => setHeroForm((prev) => ({ ...prev, textEn: v }))}
            onChangeTe={(v) => setHeroForm((prev) => ({ ...prev, textTe: v }))}
            multiline
            rows={3}
            requiredEn
            requiredTe
          />

          <div className="admin-form-btns">
            <button type="submit" className="admin-btn admin-btn-success">
              Save Hero Banner
            </button>
            <button type="button" className="admin-btn admin-btn-secondary" onClick={handleResetHero}>
              Reset to Default
            </button>
          </div>
        </form>
      )}

      {/* PRODUCTS TAB */}
      {subTab === 'products' && (
        <div>
          <div className="admin-actions-bar">
            <button
              className="admin-btn admin-btn-primary"
              onClick={() =>
                setEditingProduct({
                  id: `prod-${Date.now()}`,
                  nameEn: '',
                  nameTe: '',
                  shortDescEn: '',
                  shortDescTe: '',
                  price: 0,
                  priceDisplay: '₹0',
                  unit: '500 ml',
                  category: 'Sacred Dairy',
                  image: '',
                  mediaType: 'image',
                  mediaUrl: '',
                  mediaFit: 'cover',
                  featured: false,
                  inStock: true
                })
              }
            >
              + Add New Product
            </button>
          </div>

          {editingProduct && !products.some((p) => p.id === editingProduct.id) && (
            <form onSubmit={handleSaveProduct} className="admin-form-card">
              <h3>New Product</h3>

              <AdminBilingualField
                labelEn="Name (English):"
                labelTe="Name (Telugu):"
                valueEn={editingProduct.nameEn || ''}
                valueTe={editingProduct.nameTe || ''}
                onChangeEn={(v) => setEditingProduct((prev) => ({ ...prev, nameEn: v }))}
                onChangeTe={(v) => setEditingProduct((prev) => ({ ...prev, nameTe: v }))}
                requiredEn
                requiredTe
              />

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label>Price (Number):</label>
                  <input
                    type="number"
                    value={editingProduct.price || 0}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEditingProduct({ ...editingProduct, price: val, priceDisplay: `₹${val}` });
                    }}
                    className="admin-input"
                  />
                </div>
                <div className="admin-form-group">
                  <label>Unit (e.g. 500 ml Jar / Pack of 24):</label>
                  <input
                    type="text"
                    value={editingProduct.unit || ''}
                    onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                    className="admin-input"
                  />
                </div>
              </div>

              <AdminMediaField
                label="Product Media"
                mediaType={editingProduct.mediaType || (detectMediaKind(editingProduct).kind === 'video' ? 'video' : 'image')}
                mediaUrl={editingProduct.mediaUrl || editingProduct.image || ''}
                mediaFit={editingProduct.mediaFit || 'cover'}
                folder="goseva-products"
                allowNone={false}
                onChange={({ mediaType, mediaUrl, mediaFit }) =>
                  setEditingProduct((prev) => ({
                    ...prev,
                    mediaType,
                    mediaUrl,
                    mediaFit,
                    image: mediaType === 'image' ? mediaUrl : (prev.image || '')
                  }))
                }
              />

              <div className="admin-form-group">
                <label>Stock Status:</label>
                <select
                  value={editingProduct.inStock === false ? 'out' : 'in'}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, inStock: e.target.value === 'in' })
                  }
                  className="admin-input"
                >
                  <option value="in">In Stock</option>
                  <option value="out">Out of Stock</option>
                </select>
              </div>

              <div className="admin-form-group">
                <label>Short Description (English):</label>
                <textarea
                  rows="2"
                  value={editingProduct.shortDescEn || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, shortDescEn: e.target.value })}
                  className="admin-input"
                />
              </div>

              <div className="admin-form-group">
                <label>Short Description (Telugu):</label>
                <textarea
                  rows="2"
                  value={editingProduct.shortDescTe || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, shortDescTe: e.target.value })}
                  className="admin-input"
                />
              </div>

              <div className="admin-form-btns">
                <button type="submit" className="admin-btn admin-btn-success">Save Product</button>
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingProduct(null)}>Cancel</button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Product</th>
                  <th>Price</th>
                  <th>Unit</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const isInStock = p.inStock !== false;
                  const pMedia = detectMediaKind(p);
                  return (
                  <React.Fragment key={p.id}>
                  <tr>
                    <td>
                      {pMedia.kind === 'video' ? (
                        <span className="admin-tag">Video</span>
                      ) : (
                        <img
                          src={pMedia.url || p.image}
                          alt={p.nameEn}
                          style={{ width: '45px', height: '45px', objectFit: 'cover', borderRadius: '4px' }}
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      )}
                    </td>
                    <td>
                      <strong>{p.nameEn}</strong>
                      <div style={{ fontSize: '0.85em', color: '#666' }}>{p.nameTe}</div>
                    </td>
                    <td><strong>{p.priceDisplay || `₹${p.price}`}</strong></td>
                    <td>{p.unit}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggleStock(p)}
                        className="admin-btn admin-btn-sm"
                        style={{
                          background: isInStock ? '#e8f5e9' : '#ffebee',
                          color: isInStock ? '#2e7d32' : '#c62828',
                          borderColor: isInStock ? '#c8e6c9' : '#ffcdd2'
                        }}
                        title="Click to toggle In Stock / Out of Stock"
                      >
                        {isInStock ? '✓ In Stock' : '✕ Out of Stock'}
                      </button>
                    </td>
                    <td>
                      <button className="admin-btn admin-btn-sm" onClick={() => setEditingProduct(editingProduct?.id === p.id ? null : p)}>
                        {editingProduct?.id === p.id ? 'Close' : 'Edit'}
                      </button>
                      <button className="admin-btn admin-btn-sm admin-btn-danger" style={{ marginLeft: '6px' }} onClick={() => handleDeleteProduct(p.id)}>Delete</button>
                    </td>
                  </tr>
                  {editingProduct?.id === p.id && (
                    <tr className="admin-inline-edit-row">
                      <td colSpan={6}>
                        <form onSubmit={handleSaveProduct} className="admin-form-card">
                          <h3>Edit Product</h3>
                          <AdminBilingualField
                            labelEn="Name (English):"
                            labelTe="Name (Telugu):"
                            valueEn={editingProduct.nameEn || ''}
                            valueTe={editingProduct.nameTe || ''}
                            onChangeEn={(v) => setEditingProduct((prev) => ({ ...prev, nameEn: v }))}
                            onChangeTe={(v) => setEditingProduct((prev) => ({ ...prev, nameTe: v }))}
                            requiredEn
                            requiredTe
                          />
                          <div className="admin-form-row">
                            <div className="admin-form-group">
                              <label>Price (Number):</label>
                              <input
                                type="number"
                                value={editingProduct.price || 0}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  setEditingProduct({ ...editingProduct, price: val, priceDisplay: `₹${val}` });
                                }}
                                className="admin-input"
                              />
                            </div>
                            <div className="admin-form-group">
                              <label>Unit (e.g. 500 ml Jar / Pack of 24):</label>
                              <input
                                type="text"
                                value={editingProduct.unit || ''}
                                onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                                className="admin-input"
                              />
                            </div>
                          </div>
                          <AdminMediaField
                            label="Product Media"
                            mediaType={editingProduct.mediaType || (detectMediaKind(editingProduct).kind === 'video' ? 'video' : 'image')}
                            mediaUrl={editingProduct.mediaUrl || editingProduct.image || ''}
                            mediaFit={editingProduct.mediaFit || 'cover'}
                            folder="goseva-products"
                            allowNone={false}
                            onChange={({ mediaType, mediaUrl, mediaFit }) =>
                              setEditingProduct((prev) => ({
                                ...prev,
                                mediaType,
                                mediaUrl,
                                mediaFit,
                                image: mediaType === 'image' ? mediaUrl : (prev.image || '')
                              }))
                            }
                          />
                          <div className="admin-form-group">
                            <label>Stock Status:</label>
                            <select
                              value={editingProduct.inStock === false ? 'out' : 'in'}
                              onChange={(e) =>
                                setEditingProduct({ ...editingProduct, inStock: e.target.value === 'in' })
                              }
                              className="admin-input"
                            >
                              <option value="in">In Stock</option>
                              <option value="out">Out of Stock</option>
                            </select>
                          </div>
                          <div className="admin-form-group">
                            <label>Short Description (English):</label>
                            <textarea
                              rows="2"
                              value={editingProduct.shortDescEn || ''}
                              onChange={(e) => setEditingProduct({ ...editingProduct, shortDescEn: e.target.value })}
                              className="admin-input"
                            />
                          </div>
                          <div className="admin-form-group">
                            <label>Short Description (Telugu):</label>
                            <textarea
                              rows="2"
                              value={editingProduct.shortDescTe || ''}
                              onChange={(e) => setEditingProduct({ ...editingProduct, shortDescTe: e.target.value })}
                              className="admin-input"
                            />
                          </div>
                          <div className="admin-form-btns">
                            <button type="submit" className="admin-btn admin-btn-success">Save Product</button>
                            <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingProduct(null)}>Cancel</button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACTIVITIES TAB */}
      {subTab === 'activities' && (
        <div>
          <div className="admin-actions-bar">
            <button
              className="admin-btn admin-btn-primary"
              onClick={() =>
                setEditingActivity({
                  id: `act-${Date.now()}`,
                  titleEn: '',
                  titleTe: '',
                  descEn: '',
                  descTe: '',
                  image: '',
                  mediaType: 'image',
                  mediaUrl: '',
                  mediaFit: 'cover'
                })
              }
            >
              + Add New Activity
            </button>
          </div>

          {editingActivity && !activities.some((a) => a.id === editingActivity.id) && (
            <form onSubmit={handleSaveActivity} className="admin-form-card">
              <h3>New Activity</h3>

              <AdminBilingualField
                labelEn="Title (English):"
                labelTe="Title (Telugu):"
                valueEn={editingActivity.titleEn || ''}
                valueTe={editingActivity.titleTe || ''}
                onChangeEn={(v) => setEditingActivity((prev) => ({ ...prev, titleEn: v }))}
                onChangeTe={(v) => setEditingActivity((prev) => ({ ...prev, titleTe: v }))}
                requiredEn
                requiredTe
              />

              <AdminMediaField
                label="Activity Media"
                mediaType={editingActivity.mediaType || (detectMediaKind(editingActivity).kind === 'video' ? 'video' : 'image')}
                mediaUrl={editingActivity.mediaUrl || editingActivity.image || ''}
                mediaFit={editingActivity.mediaFit || 'cover'}
                folder="goseva-activities"
                allowNone={true}
                onChange={({ mediaType, mediaUrl, mediaFit }) =>
                  setEditingActivity((prev) => ({
                    ...prev,
                    mediaType,
                    mediaUrl,
                    mediaFit,
                    image: mediaType === 'image' ? mediaUrl : mediaType === 'none' ? '' : (prev.image || '')
                  }))
                }
              />

              <AdminBilingualField
                labelEn="Description (English):"
                labelTe="Description (Telugu):"
                valueEn={editingActivity.descEn || ''}
                valueTe={editingActivity.descTe || ''}
                onChangeEn={(v) => setEditingActivity((prev) => ({ ...prev, descEn: v }))}
                onChangeTe={(v) => setEditingActivity((prev) => ({ ...prev, descTe: v }))}
                multiline
                rows={2}
              />

              <div className="admin-form-btns">
                <button type="submit" className="admin-btn admin-btn-success">Save Activity</button>
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingActivity(null)}>Cancel</button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Image</th>
                  <th>Activity Title</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {activities.map((a) => {
                  const aMedia = detectMediaKind(a);
                  return (
                  <React.Fragment key={a.id}>
                  <tr>
                    <td>
                      {aMedia.kind === 'video' ? (
                        <span className="admin-tag">Video</span>
                      ) : aMedia.kind === 'none' ? (
                        <span className="admin-tag">Text</span>
                      ) : (
                        <img
                          src={aMedia.url || a.image}
                          alt={a.titleEn}
                          style={{ width: '50px', height: '35px', objectFit: 'cover', borderRadius: '4px' }}
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      )}
                    </td>
                    <td>
                      <strong>{a.titleEn}</strong>
                      <div style={{ fontSize: '0.85em', color: '#666' }}>{a.titleTe}</div>
                    </td>
                    <td style={{ maxWidth: '350px' }}>{a.descEn}</td>
                    <td>
                      <button className="admin-btn admin-btn-sm" onClick={() => setEditingActivity(editingActivity?.id === a.id ? null : a)}>
                        {editingActivity?.id === a.id ? 'Close' : 'Edit'}
                      </button>
                      <button className="admin-btn admin-btn-sm admin-btn-danger" style={{ marginLeft: '6px' }} onClick={() => handleDeleteActivity(a.id)}>Delete</button>
                    </td>
                  </tr>
                  {editingActivity?.id === a.id && (
                    <tr className="admin-inline-edit-row">
                      <td colSpan={4}>
                        <form onSubmit={handleSaveActivity} className="admin-form-card">
                          <h3>Edit Activity</h3>
                          <AdminBilingualField
                            labelEn="Title (English):"
                            labelTe="Title (Telugu):"
                            valueEn={editingActivity.titleEn || ''}
                            valueTe={editingActivity.titleTe || ''}
                            onChangeEn={(v) => setEditingActivity((prev) => ({ ...prev, titleEn: v }))}
                            onChangeTe={(v) => setEditingActivity((prev) => ({ ...prev, titleTe: v }))}
                            requiredEn
                            requiredTe
                          />
                          <AdminMediaField
                            label="Activity Media"
                            mediaType={editingActivity.mediaType || (detectMediaKind(editingActivity).kind === 'video' ? 'video' : 'image')}
                            mediaUrl={editingActivity.mediaUrl || editingActivity.image || ''}
                            mediaFit={editingActivity.mediaFit || 'cover'}
                            folder="goseva-activities"
                            allowNone={true}
                            onChange={({ mediaType, mediaUrl, mediaFit }) =>
                              setEditingActivity((prev) => ({
                                ...prev,
                                mediaType,
                                mediaUrl,
                                mediaFit,
                                image: mediaType === 'image' ? mediaUrl : mediaType === 'none' ? '' : (prev.image || '')
                              }))
                            }
                          />
                          <AdminBilingualField
                            labelEn="Description (English):"
                            labelTe="Description (Telugu):"
                            valueEn={editingActivity.descEn || ''}
                            valueTe={editingActivity.descTe || ''}
                            onChangeEn={(v) => setEditingActivity((prev) => ({ ...prev, descEn: v }))}
                            onChangeTe={(v) => setEditingActivity((prev) => ({ ...prev, descTe: v }))}
                            multiline
                            rows={2}
                          />
                          <div className="admin-form-btns">
                            <button type="submit" className="admin-btn admin-btn-success">Save Activity</button>
                            <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingActivity(null)}>Cancel</button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MOMENTS OF DEVOTION (GALLERY) TAB */}
      {subTab === 'gallery' && (
        <div>
          <div className="admin-actions-bar">
            <button
              className="admin-btn admin-btn-primary"
              onClick={() =>
                setEditingPhoto({
                  id: `gal-${Date.now()}`,
                  category: 'Feeding',
                  titleEn: '',
                  titleTe: '',
                  captionEn: '',
                  captionTe: '',
                  image: '',
                  mediaType: 'image',
                  mediaUrl: '',
                  mediaFit: 'cover'
                })
              }
            >
              + Add Media (Photo / Video)
            </button>
          </div>

          {editingPhoto && !gallery.some((g) => g.id === editingPhoto.id) && (
            <form onSubmit={handleSavePhoto} className="admin-form-card">
              <h3>Add Gallery Media</h3>

              <div className="admin-form-group">
                <label>Category:</label>
                <select
                  value={editingPhoto.category || 'Feeding'}
                  onChange={(e) => setEditingPhoto({ ...editingPhoto, category: e.target.value })}
                  className="admin-input"
                >
                  <option value="Feeding">Cow Feeding</option>
                  <option value="Pooja">Monthly Go Pooja</option>
                  <option value="Healthcare">Cow Healthcare</option>
                  <option value="Volunteers & Events">Volunteers &amp; Events</option>
                </select>
              </div>

              <AdminMediaField
                label="Gallery Media"
                mediaType={editingPhoto.mediaType || (detectMediaKind(editingPhoto).kind === 'video' ? 'video' : 'image')}
                mediaUrl={editingPhoto.mediaUrl || editingPhoto.image || ''}
                mediaFit={editingPhoto.mediaFit || 'cover'}
                folder="goseva-gallery"
                allowNone={true}
                onChange={({ mediaType, mediaUrl, mediaFit }) =>
                  setEditingPhoto((prev) => ({
                    ...prev,
                    mediaType,
                    mediaUrl,
                    mediaFit,
                    image: mediaType === 'image' ? mediaUrl : mediaType === 'none' ? '' : (prev.image || '')
                  }))
                }
              />

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label>Title (English):</label>
                  <input
                    type="text"
                    value={editingPhoto.titleEn || ''}
                    onChange={(e) => setEditingPhoto({ ...editingPhoto, titleEn: e.target.value })}
                    required
                    className="admin-input"
                  />
                </div>
                <div className="admin-form-group">
                  <label>Title (Telugu):</label>
                  <input
                    type="text"
                    value={editingPhoto.titleTe || ''}
                    onChange={(e) => setEditingPhoto({ ...editingPhoto, titleTe: e.target.value })}
                    className="admin-input"
                  />
                </div>
              </div>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label>Description / Caption (English):</label>
                  <textarea
                    rows="2"
                    value={editingPhoto.captionEn || ''}
                    onChange={(e) => setEditingPhoto({ ...editingPhoto, captionEn: e.target.value })}
                    className="admin-input"
                  />
                </div>
                <div className="admin-form-group">
                  <label>Description / Caption (Telugu):</label>
                  <textarea
                    rows="2"
                    value={editingPhoto.captionTe || ''}
                    onChange={(e) => setEditingPhoto({ ...editingPhoto, captionTe: e.target.value })}
                    className="admin-input"
                  />
                </div>
              </div>

              <div className="admin-form-btns">
                <button type="submit" className="admin-btn admin-btn-success">Save Gallery Item</button>
                <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingPhoto(null)}>Cancel</button>
              </div>
            </form>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Media</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {gallery.map((g) => {
                  const gMedia = detectMediaKind(g);
                  return (
                  <React.Fragment key={g.id}>
                  <tr>
                    <td>
                      {gMedia.kind === 'video' ? (
                        <span className="admin-tag">Video</span>
                      ) : gMedia.kind === 'none' ? (
                        <span className="admin-tag">Text</span>
                      ) : (
                        <img
                          src={gMedia.url || g.image}
                          alt={g.titleEn}
                          style={{ width: '64px', height: '44px', objectFit: 'cover', borderRadius: '4px' }}
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      )}
                    </td>
                    <td>
                      <strong>{g.titleEn}</strong>
                      {g.titleTe && <div style={{ fontSize: '0.85em', color: '#666' }}>{g.titleTe}</div>}
                    </td>
                    <td><span className="admin-tag">{g.category}</span></td>
                    <td style={{ maxWidth: '300px' }}>{g.captionEn}</td>
                    <td>
                      <button className="admin-btn admin-btn-sm" onClick={() => setEditingPhoto(editingPhoto?.id === g.id ? null : g)}>
                        {editingPhoto?.id === g.id ? 'Close' : 'Edit'}
                      </button>
                      <button className="admin-btn admin-btn-sm admin-btn-danger" style={{ marginLeft: '6px' }} onClick={() => handleDeletePhoto(g.id)}>Delete</button>
                    </td>
                  </tr>
                  {editingPhoto?.id === g.id && (
                    <tr className="admin-inline-edit-row">
                      <td colSpan={5}>
                        <form onSubmit={handleSavePhoto} className="admin-form-card">
                          <h3>Edit Gallery Media</h3>
                          <div className="admin-form-group">
                            <label>Category:</label>
                            <select
                              value={editingPhoto.category || 'Feeding'}
                              onChange={(e) => setEditingPhoto({ ...editingPhoto, category: e.target.value })}
                              className="admin-input"
                            >
                              <option value="Feeding">Cow Feeding</option>
                              <option value="Pooja">Monthly Go Pooja</option>
                              <option value="Healthcare">Cow Healthcare</option>
                              <option value="Volunteers & Events">Volunteers &amp; Events</option>
                            </select>
                          </div>
                          <AdminMediaField
                            label="Gallery Media"
                            mediaType={editingPhoto.mediaType || (detectMediaKind(editingPhoto).kind === 'video' ? 'video' : 'image')}
                            mediaUrl={editingPhoto.mediaUrl || editingPhoto.image || ''}
                            mediaFit={editingPhoto.mediaFit || 'cover'}
                            folder="goseva-gallery"
                            allowNone={true}
                            onChange={({ mediaType, mediaUrl, mediaFit }) =>
                              setEditingPhoto((prev) => ({
                                ...prev,
                                mediaType,
                                mediaUrl,
                                mediaFit,
                                image: mediaType === 'image' ? mediaUrl : mediaType === 'none' ? '' : (prev.image || '')
                              }))
                            }
                          />
                          <div className="admin-form-row">
                            <div className="admin-form-group">
                              <label>Title (English):</label>
                              <input
                                type="text"
                                value={editingPhoto.titleEn || ''}
                                onChange={(e) => setEditingPhoto({ ...editingPhoto, titleEn: e.target.value })}
                                required
                                className="admin-input"
                              />
                            </div>
                            <div className="admin-form-group">
                              <label>Title (Telugu):</label>
                              <input
                                type="text"
                                value={editingPhoto.titleTe || ''}
                                onChange={(e) => setEditingPhoto({ ...editingPhoto, titleTe: e.target.value })}
                                className="admin-input"
                              />
                            </div>
                          </div>
                          <div className="admin-form-row">
                            <div className="admin-form-group">
                              <label>Description / Caption (English):</label>
                              <textarea
                                rows="2"
                                value={editingPhoto.captionEn || ''}
                                onChange={(e) => setEditingPhoto({ ...editingPhoto, captionEn: e.target.value })}
                                className="admin-input"
                              />
                            </div>
                            <div className="admin-form-group">
                              <label>Description / Caption (Telugu):</label>
                              <textarea
                                rows="2"
                                value={editingPhoto.captionTe || ''}
                                onChange={(e) => setEditingPhoto({ ...editingPhoto, captionTe: e.target.value })}
                                className="admin-input"
                              />
                            </div>
                          </div>
                          <div className="admin-form-btns">
                            <button type="submit" className="admin-btn admin-btn-success">Save Gallery Item</button>
                            <button type="button" className="admin-btn admin-btn-secondary" onClick={() => setEditingPhoto(null)}>Cancel</button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  )}
                  </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

