export interface ExcelColumnDef {
	header : string;
	key    : string;
	width? : number;
}

export const downloadExcelSheet = async (
	sheetName : string,
	columns   : ExcelColumnDef[],
	rows      : Record<string, string | number>[],
	filename  : string
): Promise<void> => {
	const ExcelJS = await import( 'exceljs' );
	const workbook = new ExcelJS.Workbook();
	const sheet    = workbook.addWorksheet( sheetName );

	sheet.columns = columns;

	for ( const row of rows ) {
		sheet.addRow( row );
	}

	const buffer: ArrayBuffer = await workbook.xlsx.writeBuffer();
	const blob: Blob          = new Blob( [ buffer ], {
		type : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	});

	const downloadUrl: string = window.URL.createObjectURL( blob );
	const link: HTMLAnchorElement = document.createElement( 'a' );
	link.href     = downloadUrl;
	link.download = filename;
	document.body.appendChild( link );
	link.click();
	link.remove();
	window.URL.revokeObjectURL( downloadUrl );
};
