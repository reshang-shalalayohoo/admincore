// PDF Generation Service for DTR Forms
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface DTRData {
  user: {
    first_name: string;
    last_name: string;
    employee_id: string;
    department: string;
  };
  month: string;
  records: any[];
  total_hours: number;
  total_undertime: number;
}

export const generateDTRPDF = async (dtrData: DTRData, month: string): Promise<void> => {
  try {
    // Create a temporary div with the DTR content
    const tempDiv = document.createElement('div');
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.style.top = '0';
    tempDiv.style.width = '800px';
    tempDiv.style.background = '#fff';
    tempDiv.style.padding = '20px';
    
    // Generate DTR HTML
    tempDiv.innerHTML = generateDTRHTML(dtrData, month);
    document.body.appendChild(tempDiv);

    // Convert to canvas
    const canvas = await html2canvas(tempDiv, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: 800,
      height: 600
    });

    // Remove temporary div
    document.body.removeChild(tempDiv);

    // Create PDF
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('landscape', 'mm', 'a4');
    
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    
    const imgWidth = pdfWidth - 20; // 10mm margin on each side
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, Math.min(imgHeight, pdfHeight - 20));
    
    // Download PDF
    const fileName = `DTR_${dtrData.user.last_name}_${dtrData.user.first_name}_${month}.pdf`;
    pdf.save(fileName);
    
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF');
  }
};

const generateDTRHTML = (dtrData: DTRData, month: string): string => {
  const getDaysInMonth = (monthStr: string) => {
    const [y, m] = monthStr.split("-").map(Number);
    return new Date(y, m, 0).getDate();
  };

  const fmtTime = (t: string | null) => {
    if (!t) return "";
    const [h, m] = t.split(":");
    const hr = parseInt(h);
    return `${hr > 12 ? hr - 12 : hr}:${m} ${hr >= 12 ? "PM" : "AM"}`;
  };

  const days = Array.from({ length: getDaysInMonth(month) }, (_, i) => {
    const day = i + 1;
    const dateStr = `${month}-${String(day).padStart(2, "0")}`;
    const rec = dtrData.records.find((r: any) => r.date.slice(0, 10) === dateStr);
    const dayOfWeek = new Date(dateStr).getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    
    return `
      <tr style="background: ${isWeekend ? '#f5f5f5' : 'transparent'}; height: 18px;">
        <td style="border: 1px solid #000; padding: 1px 3px; text-align: center; font-weight: bold; font-size: 9px;">${day}</td>
        <td style="border: 1px solid #000; padding: 1px 2px; text-align: center; font-size: 8px;">${rec ? fmtTime(rec.am_in) : ""}</td>
        <td style="border: 1px solid #000; padding: 1px 2px; text-align: center; font-size: 8px;">${rec ? fmtTime(rec.am_out) : ""}</td>
        <td style="border: 1px solid #000; padding: 1px 2px; text-align: center; font-size: 8px;">${rec ? fmtTime(rec.pm_in) : ""}</td>
        <td style="border: 1px solid #000; padding: 1px 2px; text-align: center; font-size: 8px;">${rec ? fmtTime(rec.pm_out) : ""}</td>
        <td style="border: 1px solid #000; padding: 1px 2px; text-align: center; font-size: 8px;">${rec && Number(rec.undertime_minutes) > 0 ? Math.floor(Number(rec.undertime_minutes) / 60) : ""}</td>
        <td style="border: 1px solid #000; padding: 1px 2px; text-align: center; font-size: 8px;">${rec && Number(rec.undertime_minutes) > 0 ? Number(rec.undertime_minutes) % 60 : ""}</td>
      </tr>
    `;
  }).join('');

  return `
    <div style="display: flex; gap: 20px; justify-content: center;">
      ${[1, 2].map(() => `
        <div style="width: 380px; font-family: 'Times New Roman', serif; font-size: 11px; color: #000; border: 2px solid #000; padding: 12px;">
          <div style="text-align: center; margin-bottom: 8px;">
            <p style="font-size: 10px; margin: 0; font-weight: normal;">Civil Service Form No. 48</p>
            <div style="margin: 4px 0; font-size: 8px; text-align: center;">-----o0o-----</div>
            <h4 style="font-size: 13px; font-weight: bold; margin: 4px 0; letter-spacing: 1px;">DAILY TIME RECORD</h4>
          </div>

          <div style="text-align: center; font-size: 14px; font-weight: bold; border-bottom: 2px solid #000; padding: 6px 0; margin: 8px 20px 4px 20px; text-transform: uppercase;">
            ${dtrData.user.first_name} ${dtrData.user.last_name}
          </div>
          <p style="text-align: center; font-size: 9px; margin: 2px 0 8px 0; font-style: italic;">(Name)</p>

          <div style="margin-bottom: 8px;">
            <p style="font-size: 10px; margin: 2px 0;">
              For the month of: <strong>${new Date(month + "-01").toLocaleString("en-US", { month: "long", year: "numeric" })}</strong>
            </p>
            <div style="display: flex; justify-content: space-between; font-size: 9px; margin: 4px 0;">
              <div>
                <span>Official hours for arrival and departure:</span>
                <div style="margin-left: 10px;">Regular days</div>
                <div style="margin-left: 10px;">Saturdays</div>
              </div>
            </div>
          </div>

          <table style="width: 100%; border-collapse: collapse; font-size: 9px; margin-bottom: 8px;">
            <thead>
              <tr>
                <th rowspan="2" style="border: 1px solid #000; padding: 4px 2px; width: 25px; font-size: 8px; font-weight: bold;">Day</th>
                <th colspan="2" style="border: 1px solid #000; padding: 2px; font-size: 9px; font-weight: bold;">A.M.</th>
                <th colspan="2" style="border: 1px solid #000; padding: 2px; font-size: 9px; font-weight: bold;">P.M.</th>
                <th colspan="2" style="border: 1px solid #000; padding: 2px; font-size: 8px; font-weight: bold;">UNDERTIME</th>
              </tr>
              <tr>
                <th style="border: 1px solid #000; padding: 2px; font-size: 7px; width: 50px;">Arrival</th>
                <th style="border: 1px solid #000; padding: 2px; font-size: 7px; width: 50px;">Departure</th>
                <th style="border: 1px solid #000; padding: 2px; font-size: 7px; width: 50px;">Arrival</th>
                <th style="border: 1px solid #000; padding: 2px; font-size: 7px; width: 50px;">Departure</th>
                <th style="border: 1px solid #000; padding: 2px; font-size: 7px; width: 30px;">Hours</th>
                <th style="border: 1px solid #000; padding: 2px; font-size: 7px; width: 30px;">Minutes</th>
              </tr>
            </thead>
            <tbody>
              ${days}
              <tr style="font-weight: bold; background: #f8f8f8;">
                <td colspan="5" style="border: 1px solid #000; padding: 3px; text-align: right; font-size: 9px; font-weight: bold;">TOTAL</td>
                <td style="border: 1px solid #000; padding: 3px; text-align: center; font-size: 9px; font-weight: bold;">${Math.floor(dtrData.total_undertime / 60)}</td>
                <td style="border: 1px solid #000; padding: 3px; text-align: center; font-size: 9px; font-weight: bold;">${dtrData.total_undertime % 60}</td>
              </tr>
            </tbody>
          </table>

          <div style="margin-top: 12px; font-size: 9px;">
            <p style="text-align: center; margin: 4px 0; line-height: 1.2;">
              I certify on my honor that the above is a true and correct report of the hours of work performed, 
              record of which was made daily at the time of arrival and departure from office.
            </p>
            
            <div style="border-top: 1px solid #000; margin: 20px 30px 2px 30px; text-align: center;"></div>
            <p style="text-align: center; font-size: 8px; margin: 2px 0 12px 0;">Signature</p>
            
            <p style="text-align: center; margin: 4px 0; line-height: 1.2;">
              Verified as to the prescribed office hours.
            </p>
            
            <div style="border-top: 1px solid #000; margin: 20px 30px 2px 30px; text-align: center;"></div>
            <p style="text-align: center; font-size: 8px; margin: 2px 0;">In Charge</p>
          </div>
        </div>
      `).join('')}
    </div>
  `;
};