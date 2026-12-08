import { useEffect, useRef, useState } from 'react';
import {
  Download,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
  FolderOpen,
  RotateCw,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getTodayDateStr } from '../data/seedData';
import {
  deletePatientReport,
  getReportBlobUrl,
  listPatientReports,
  uploadPatientReport,
} from '../services/reportService';
import type { PatientReport, ReportCategory } from '../types/clinic';
import { formatDisplayDate } from '../utils/sharePrescription';

interface ReportsFolderProps {
  patientId: string;
  uploadedBy: string;
  onCountChange?: (count: number) => void;
}

const CATEGORIES: ReportCategory[] = [
  'MRI',
  'CT / X-Ray',
  'Ultrasound',
  'Lab Report',
  'ECG',
  'Other',
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageMime(mimeType: string, fileName: string): boolean {
  if (mimeType.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(fileName);
}

function isPdfMime(mimeType: string, fileName: string): boolean {
  if (mimeType === 'application/pdf') return true;
  return /\.pdf$/i.test(fileName);
}

export function ReportsFolder({
  patientId,
  uploadedBy,
  onCountChange,
}: ReportsFolderProps) {
  const [reports, setReports] = useState<PatientReport[]>([]);
  const [activeFolder, setActiveFolder] = useState<'All' | ReportCategory>('All');
  const [loading, setLoading] = useState(true);

  // Upload form state
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ReportCategory>('MRI');
  const [reportDate, setReportDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Viewer modal state
  const [viewingReport, setViewingReport] = useState<PatientReport | null>(null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  async function loadReports() {
    setLoading(true);
    try {
      const list = await listPatientReports(patientId);
      setReports(list);
      onCountChange?.(list.length);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadReports();
  }, [patientId]);

  useEffect(() => {
    return () => {
      if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    };
  }, [viewerUrl]);

  function handleFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    if (file && !title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  }

  async function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    try {
      await uploadPatientReport({
        patientId,
        title: title.trim() || selectedFile.name,
        category,
        reportDate,
        notes,
        uploadedBy,
        file: selectedFile,
      });
      setSelectedFile(null);
      setTitle('');
      setNotes('');
      setReportDate(getTodayDateStr());
      if (fileInputRef.current) fileInputRef.current.value = '';
      setShowUploadForm(false);
      await loadReports();
    } finally {
      setUploading(false);
    }
  }

  async function handleOpenViewer(report: PatientReport) {
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    const url = await getReportBlobUrl(report.id);
    setZoom(1);
    setRotation(0);
    setViewingReport(report);
    setViewerUrl(url);
  }

  function handleCloseViewer() {
    if (viewerUrl) URL.revokeObjectURL(viewerUrl);
    setViewerUrl(null);
    setViewingReport(null);
  }

  async function handleDownload(report: PatientReport) {
    const url = await getReportBlobUrl(report.id);
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = report.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleDelete(report: PatientReport) {
    const confirmed = window.confirm(
      `Delete "${report.title}" from this patient's folder?`
    );
    if (!confirmed) return;
    await deletePatientReport(report.id);
    if (viewingReport?.id === report.id) {
      handleCloseViewer();
    }
    await loadReports();
  }

  const filteredReports =
    activeFolder === 'All'
      ? reports
      : reports.filter((r) => r.category === activeFolder);

  return (
    <div className="tab-panel no-print">
      <div className="card">
        <div className="card-header">
          <div className="section-title-row">
            <FolderOpen size={19} className="icon-teal" />
            <div>
              <h2>Reports &amp; Scans Folder</h2>
              <p className="muted">
                Store and view MRIs, CT/X-Rays, Ultrasounds, ECGs, and PDF lab reports.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowUploadForm((prev) => !prev)}
          >
            <Upload size={15} />
            <span>{showUploadForm ? 'Close Upload' : 'Upload Scan / Report'}</span>
          </button>
        </div>

        {/* Upload Form */}
        {showUploadForm && (
          <form className="upload-panel" onSubmit={handleUploadSubmit}>
            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="report-file">Select File (Image or PDF) *</label>
                <input
                  id="report-file"
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFilePicked}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="report-category">Folder / Category *</label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-field">
                <label htmlFor="report-title">Report Title *</label>
                <input
                  id="report-title"
                  type="text"
                  placeholder="e.g. Brain MRI, Chest X-Ray, HbA1c Lab Report"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="report-date">Report Date</label>
                <input
                  id="report-date"
                  type="date"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="report-notes">Key Findings / Notes (Optional)</label>
              <input
                id="report-notes"
                type="text"
                placeholder="e.g. Mild L4-L5 disc bulge, Fasting sugar 118 mg/dL"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="upload-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowUploadForm(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={!selectedFile || uploading}
              >
                <Upload size={14} />
                <span>{uploading ? 'Saving...' : 'Save to Folder'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Category Folder Pills */}
        <div className="folder-pills">
          <button
            type="button"
            className={`folder-pill ${activeFolder === 'All' ? 'active' : ''}`}
            onClick={() => setActiveFolder('All')}
          >
            All <span className="tabular">{reports.length}</span>
          </button>
          {CATEGORIES.map((cat) => {
            const count = reports.filter((r) => r.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                className={`folder-pill ${activeFolder === cat ? 'active' : ''}`}
                onClick={() => setActiveFolder(cat)}
              >
                {cat} <span className="tabular">{count}</span>
              </button>
            );
          })}
        </div>

        {/* Reports Grid */}
        {loading ? (
          <div className="empty-state">Loading reports...</div>
        ) : filteredReports.length === 0 ? (
          <div className="empty-state">
            <FolderOpen size={30} className="muted" />
            <p>
              {activeFolder === 'All'
                ? 'No scans or reports saved for this patient yet.'
                : `No files in the "${activeFolder}" folder yet.`}
            </p>
            <button
              type="button"
              className="btn btn-outline-teal btn-sm"
              onClick={() => setShowUploadForm(true)}
            >
              <Upload size={14} />
              <span>Upload First Report</span>
            </button>
          </div>
        ) : (
          <div className="reports-grid">
            {filteredReports.map((rep) => {
              const isImg = isImageMime(rep.mimeType, rep.fileName);
              return (
                <article key={rep.id} className="report-card">
                  <div className="report-card-top">
                    <span className="report-type-icon">
                      {isImg ? <FileImage size={20} /> : <FileText size={20} />}
                    </span>
                    <span className="badge badge-teal">{rep.category}</span>
                  </div>

                  <div className="report-card-body">
                    <strong className="report-title">{rep.title}</strong>
                    <div className="muted small-text tabular">
                      {formatDisplayDate(rep.reportDate)} ·{' '}
                      {formatFileSize(rep.fileSize)}
                    </div>
                    {rep.notes && <p className="report-notes">{rep.notes}</p>}
                    <div className="report-uploader">
                      Added by {rep.uploadedBy}
                    </div>
                  </div>

                  <div className="report-card-actions">
                    <button
                      type="button"
                      className="btn btn-outline-teal btn-sm"
                      onClick={() => void handleOpenViewer(rep)}
                    >
                      <Eye size={14} />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => void handleDownload(rep)}
                      title="Download file"
                    >
                      <Download size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn danger"
                      onClick={() => void handleDelete(rep)}
                      title="Delete report"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Built-in Scan & PDF Viewer Modal */}
      {viewingReport && viewerUrl && (
        <div className="modal-backdrop" onClick={handleCloseViewer}>
          <div
            className="modal-card viewer-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="badge badge-teal">{viewingReport.category}</span>
                <div>
                  <h3>{viewingReport.title}</h3>
                  <p className="muted small-text">
                    {formatDisplayDate(viewingReport.reportDate)} ·{' '}
                    {viewingReport.fileName}
                    {viewingReport.notes ? ` · ${viewingReport.notes}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={handleCloseViewer}
              >
                <X size={18} />
              </button>
            </div>

            {isImageMime(viewingReport.mimeType, viewingReport.fileName) && (
              <div className="viewer-toolbar">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
                >
                  <ZoomOut size={14} />
                </button>
                <span className="tabular small-text">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
                >
                  <ZoomIn size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                >
                  <RotateCw size={14} />
                  <span>Rotate</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setZoom(1);
                    setRotation(0);
                  }}
                >
                  Reset
                </button>
              </div>
            )}

            <div className="viewer-stage">
              {isImageMime(viewingReport.mimeType, viewingReport.fileName) ? (
                <div className="viewer-image-canvas">
                  <img
                    src={viewerUrl}
                    alt={viewingReport.title}
                    style={{
                      transform: `scale(${zoom}) rotate(${rotation}deg)`,
                    }}
                  />
                </div>
              ) : isPdfMime(viewingReport.mimeType, viewingReport.fileName) ? (
                <iframe
                  src={viewerUrl}
                  title={viewingReport.title}
                  className="viewer-pdf-frame"
                />
              ) : (
                <div className="empty-state">
                  <FileText size={36} className="muted" />
                  <p>Preview is not available for this file format.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => void handleDownload(viewingReport)}
                  >
                    <Download size={14} />
                    <span>Download {viewingReport.fileName}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <a
                href={viewerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <ExternalLink size={14} />
                <span>Open in New Tab</span>
              </a>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void handleDownload(viewingReport)}
              >
                <Download size={14} />
                <span>Download</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
