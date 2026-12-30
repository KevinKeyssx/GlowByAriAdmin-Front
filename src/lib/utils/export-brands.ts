import { downloadExcelSheet } from '$lib/utils/export-excel';
import type { BrandWithCounts } from '$lib/types/brand';

export const exportBrandsClientSideExcel = async (
	brands   : BrandWithCounts[],
	filename : string = 'marcas-en-pantalla.xlsx'
): Promise<void> => {
	const rows: Record<string, string | number>[] = brands.map( ( b: BrandWithCounts ) => ({
		slug        : b.slug,
		name        : b.name,
		status      : b.isActive ? 'Activo' : 'Inactivo',
		products    : b._count?.products ?? 0,
		description : b.description || '-',
		createdAt   : new Date( b.createdAt ).toLocaleDateString( 'es-CL' ),
	}) );

	await downloadExcelSheet(
		'Marcas',
		[
			{ header : 'ID / Slug',          key : 'slug',        width : 24 },
			{ header : 'Nombre Marca',       key : 'name',        width : 26 },
			{ header : 'Estado',             key : 'status',      width : 12 },
			{ header : 'Prendas Vinculadas', key : 'products',    width : 18 },
			{ header : 'Descripción',        key : 'description', width : 40 },
			{ header : 'Fecha Registro',     key : 'createdAt',   width : 15 },
		],
		rows,
		filename
	);
};

export const exportBrandsClientSidePdf = async (
	brands   : BrandWithCounts[],
	filename : string = 'marcas-en-pantalla.pdf'
): Promise<void> => {
	const [ { default : jsPDF }, { default : autoTable } ] = await Promise.all([
		import( 'jspdf' ),
		import( 'jspdf-autotable' ),
	]);

	const doc = new jsPDF({
		orientation : 'landscape',
		unit        : 'pt',
		format      : 'a4',
	});

	doc.setFontSize( 16 );
	doc.setTextColor( 225, 29, 72 );
	doc.text( 'GlowByAri - Catálogo de Marcas y Diseñadores', 24, 30 );

	doc.setFontSize( 9 );
	doc.setTextColor( 107, 114, 128 );
	doc.text( `Exportado el: ${ new Date().toLocaleString( 'es-CL' ) } | Total: ${ brands.length } marcas`, 24, 46 );

	const tableHeaders: string[] = [
		'Nombre Marca',
		'Slug',
		'Estado',
		'Prendas',
		'Descripción',
		'Fecha Registro',
	];

	const tableData: string[][] = brands.map( ( b: BrandWithCounts ): string[] => {
		return [
			b.name,
			b.slug,
			b.isActive ? 'Activo' : 'Inactivo',
			( b._count?.products ?? 0 ).toString(),
			b.description || '-',
			new Date( b.createdAt ).toLocaleDateString( 'es-CL' ),
		];
	});

	autoTable( doc, {
		startY     : 58,
		head       : [ tableHeaders ],
		body       : tableData,
		theme      : 'grid',
		headStyles : {
			fillColor : [ 225, 29, 72 ],
			textColor : [ 255, 255, 255 ],
			fontStyle : 'bold',
			fontSize  : 8,
			halign    : 'center',
		},
		styles : {
			fontSize    : 7,
			cellPadding : 4,
		},
		alternateRowStyles : {
			fillColor : [ 249, 250, 251 ],
		},
		columnStyles : {
			0 : { cellWidth : 140, fontStyle : 'bold' },
			1 : { cellWidth : 120 },
			2 : { cellWidth : 70, halign : 'center' },
			3 : { cellWidth : 70, halign : 'center' },
			4 : { cellWidth : 260 },
			5 : { cellWidth : 100, halign : 'center' },
		},
	});

	doc.save( filename );
};
