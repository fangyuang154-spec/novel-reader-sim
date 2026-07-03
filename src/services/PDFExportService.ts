/**
 * PDF 导出服务
 * 纯前端实现：html2canvas + jsPDF
 * 将 Dashboard 和 Report 页面导出为 PDF 文件
 */

import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export interface PDFExportOptions {
  /** PDF 文件名 */
  fileName?: string;
  /** 页面方向 */
  orientation?: 'portrait' | 'landscape';
  /** 页面格式 */
  format?: 'a4' | 'a3' | 'letter';
  /** 是否包含页码 */
  showPageNumbers?: boolean;
}

export class PDFExportService {
  private defaultOptions: Required<PDFExportOptions> = {
    fileName: 'novel-reader-report',
    orientation: 'portrait',
    format: 'a4',
    showPageNumbers: true,
  };

  /**
   * 导出单个 DOM 元素为 PDF
   */
  async exportElement(
    element: HTMLElement,
    options: PDFExportOptions = {}
  ): Promise<void> {
    const opts = { ...this.defaultOptions, ...options };

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#0f0f23',
      logging: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: opts.orientation,
      unit: 'mm',
      format: opts.format,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth - 20; // 10mm margin each side
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 10; // top margin

    // 第一页
    pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
    heightLeft -= pageHeight - 20;
    position = 10;

    // 多页处理
    while (heightLeft > 0) {
      position = -(pageHeight - 20 - heightLeft);
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
      heightLeft -= pageHeight - 20;
      position = 10;
    }

    // 添加页码
    if (opts.showPageNumbers) {
      const totalPages = pdf.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(10);
        pdf.setTextColor(148, 163, 184);
        pdf.text(
          `${i} / ${totalPages}`,
          pageWidth / 2,
          pageHeight - 10,
          { align: 'center' }
        );
      }
    }

    pdf.save(`${opts.fileName}.pdf`);
  }

  /**
   * 导出多个 DOM 元素为多页 PDF
   */
  async exportMultipleElements(
    elements: HTMLElement[],
    options: PDFExportOptions = {}
  ): Promise<void> {
    const opts = { ...this.defaultOptions, ...options };

    const pdf = new jsPDF({
      orientation: opts.orientation,
      unit: 'mm',
      format: opts.format,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    for (let i = 0; i < elements.length; i++) {
      if (i > 0) {
        pdf.addPage();
      }

      const element = elements[i];
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#0f0f23',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const imgWidth = pageWidth - 20;
      const imgHeight = Math.min(
        (canvas.height * imgWidth) / canvas.width,
        pageHeight - 30
      );

      pdf.addImage(imgData, 'PNG', 10, 15, imgWidth, imgHeight);
    }

    // 页码
    if (opts.showPageNumbers) {
      const totalPages = pdf.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(10);
        pdf.setTextColor(148, 163, 184);
        pdf.text(`${i} / ${totalPages}`, pageWidth / 2, pageHeight - 10, {
          align: 'center',
        });
      }
    }

    pdf.save(`${opts.fileName}.pdf`);
  }
}

/** 单例 */
export const pdfExportService = new PDFExportService();
