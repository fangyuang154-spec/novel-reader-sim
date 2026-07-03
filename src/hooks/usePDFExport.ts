/**
 * usePDFExport Hook
 * 封装 PDF 导出逻辑
 */

import { useState, useCallback } from 'react';
import { pdfExportService, type PDFExportOptions } from '../services/PDFExportService';

export function usePDFExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 导出单个元素 */
  const exportElement = useCallback(
    async (element: HTMLElement, options: PDFExportOptions = {}): Promise<boolean> => {
      setIsExporting(true);
      setError(null);

      try {
        await pdfExportService.exportElement(element, options);
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'PDF 导出失败';
        setError(message);
        console.error('PDF export error:', err);
        return false;
      } finally {
        setIsExporting(false);
      }
    },
    []
  );

  /** 导出多个元素 */
  const exportMultiple = useCallback(
    async (elements: HTMLElement[], options: PDFExportOptions = {}): Promise<boolean> => {
      setIsExporting(true);
      setError(null);

      try {
        await pdfExportService.exportMultipleElements(elements, options);
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'PDF 导出失败';
        setError(message);
        console.error('PDF export error:', err);
        return false;
      } finally {
        setIsExporting(false);
      }
    },
    []
  );

  return {
    isExporting,
    error,
    exportElement,
    exportMultiple,
  };
}
