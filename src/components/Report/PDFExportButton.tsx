import { useState } from 'react';
import { Button, CircularProgress } from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { pdfExportService } from '../../services/PDFExportService';

interface PDFExportButtonProps {
  /** 要导出的目标元素 */
  targetRef: React.RefObject<HTMLElement | null>;
  /** PDF 文件名 */
  fileName?: string;
  /** 按钮文案 */
  label?: string;
}

export default function PDFExportButton({
  targetRef,
  fileName = 'novel-reader-report',
  label = '导出 PDF',
}: PDFExportButtonProps): JSX.Element {
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async (): Promise<void> => {
    if (!targetRef.current) return;

    setIsExporting(true);
    try {
      await pdfExportService.exportElement(targetRef.current, {
        fileName,
        orientation: 'portrait',
        format: 'a4',
        showPageNumbers: true,
      });
    } catch (error) {
      console.error('PDF export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Button
      variant="outlined"
      startIcon={
        isExporting ? (
          <CircularProgress size={18} sx={{ color: '#6366f1' }} />
        ) : (
          <PictureAsPdfIcon />
        )
      }
      onClick={handleExport}
      disabled={isExporting}
      sx={{
        borderColor: 'rgba(99,102,241,0.3)',
        color: '#818cf8',
        '&:hover': {
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99,102,241,0.1)',
        },
      }}
    >
      {isExporting ? '导出中...' : label}
    </Button>
  );
}
