/**
 * Export Utilities - CSV and PDF export functions
 * Provides client-side data export functionality
 */

// ============================================================================
// CSV EXPORT
// ============================================================================

export interface ExportColumn<T = any> {
  header: string;
  key: keyof T | ((item: T) => any);
  format?: (value: any) => string;
}

export interface CSVExportOptions<T = any> {
  filename: string;
  data: T[];
  columns: ExportColumn<T>[];
}

/**
 * Export data to CSV file
 * @param options - CSV export options
 */
export function exportToCSV<T = any>(options: CSVExportOptions<T>): void {
  const { filename, data, columns } = options;

  // Create CSV header row
  const headers = columns.map(col => escapeCSV(col.header));
  const headerRow = headers.join(',');

  // Create CSV data rows
  const dataRows = data.map(item => {
    const values = columns.map(col => {
      // Get value
      let value: any;
      if (typeof col.key === 'function') {
        value = col.key(item);
      } else {
        value = item[col.key];
      }

      // Format value if formatter provided
      if (col.format) {
        value = col.format(value);
      }

      // Convert to string and escape
      return escapeCSV(String(value ?? ''));
    });
    return values.join(',');
  });

  // Combine header and data
  const csv = [headerRow, ...dataRows].join('\n');

  // Create and trigger download
  downloadFile(csv, filename, 'text/csv;charset=utf-8;');
}

/**
 * Escape CSV value (handle quotes, commas, newlines)
 */
function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

// ============================================================================
// PDF EXPORT
// ============================================================================

export interface PDFExportOptions {
  filename: string;
  title: string;
  subtitle?: string;
  data: Record<string, any>[];
  columns: ExportColumn[];
  orientation?: 'portrait' | 'landscape';
  includeDate?: boolean;
}

/**
 * Export data to PDF file
 * Uses jsPDF library (must be installed)
 * @param options - PDF export options
 */
export async function exportToPDF(options: PDFExportOptions): Promise<void> {
  const { filename, title, subtitle, data, columns, orientation = 'portrait', includeDate = true } = options;

  try {
    // Dynamically import jsPDF (lazy load)
    const { jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');

    // Create PDF document
    const doc = new jsPDF({
      orientation,
      unit: 'mm',
      format: 'a4',
    });

    // Add title
    doc.setFontSize(18);
    doc.text(title, 14, 20);

    // Add subtitle if provided
    let yPos = 25;
    if (subtitle) {
      doc.setFontSize(12);
      doc.text(subtitle, 14, yPos);
      yPos += 5;
    }

    // Add date if requested
    if (includeDate) {
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, yPos);
      yPos += 5;
    }

    // Prepare table data
    const headers = columns.map(col => col.header);
    const rows = data.map(item =>
      columns.map(col => {
        let value: any;
        if (typeof col.key === 'function') {
          value = col.key(item);
        } else {
          value = item[col.key];
        }
        if (col.format) {
          value = col.format(value);
        }
        return String(value ?? '');
      })
    );

    // Add table
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: yPos + 5,
      theme: 'grid',
      styles: {
        fontSize: 9,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [15, 33, 64], // Legal navy
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      alternateRowStyles: {
        fillColor: [250, 248, 245], // Legal tan
      },
    });

    // Add footer
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(
        `Page ${i} of ${pageCount}`,
        doc.internal.pageSize.width / 2,
        doc.internal.pageSize.height - 10,
        { align: 'center' }
      );
    }

    // Download PDF
    doc.save(filename);
  } catch (error) {
    console.error('PDF export failed:', error);
    throw new Error('PDF export is not available. Please ensure jsPDF is installed.');
  }
}

// ============================================================================
// COMMON UTILITIES
// ============================================================================

/**
 * Download file (blob or text)
 */
function downloadFile(content: string | Blob, filename: string, mimeType: string): void {
  const blob = typeof content === 'string' ? new Blob([content], { type: mimeType }) : content;

  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Clean up
  setTimeout(() => URL.revokeObjectURL(link.href), 100);
}

/**
 * Format date for export
 */
export function formatDateForExport(date: Date | string | null | undefined): string {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
}

/**
 * Format currency for export
 */
export function formatCurrencyForExport(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) return '';
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Format status for export (uppercase)
 */
export function formatStatusForExport(status: string | null | undefined): string {
  if (!status) return '';
  return status.toUpperCase().replace(/-/g, ' ');
}
