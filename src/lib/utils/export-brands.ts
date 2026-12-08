import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { BrandWithCounts } from '$lib/types/brand';

export const exportBrandsClientSideExcel = (
	brands   : BrandWithCounts[],
	filename : string = 'marcas-en-pantalla.xlsx'
): void => {
	const rows = brands.map( ( b: BrandWithCounts ) => {
		return {
			'ID / Slug'          : b.slug,
			'Nombre Marca'       : b.name,
			'Estado'             : b.isActive ? 'Activo' : 'Inactivo',
			'Prendas Vinculadas' : b._count?.products ?? 0,
			'Descripción'        : b.description || '-',
			'Fecha Registro'     : new Date( b.createdAt ).toLocaleDateString( 'es-CL' ),
		};
	});

	const worksheet = XLSX.utils.json_to_sheet( rows );
	const workbook = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet( workbook, worksheet, 'Marcas' );
	XLSX.writeFile( workbook, filename );
};

export const exportBrandsClientSidePdf = (
	brands   : BrandWithCounts[],
	filename : string = 'marcas-en-pantalla.pdf'
): void => {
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
			0 : { cellWidth: 140, fontStyle: 'bold' },
			1 : { cellWidth: 120 },
			2 : { cellWidth: 70, halign: 'center' },
			3 : { cellWidth: 70, halign: 'center' },
			4 : { cellWidth: 260 },
			5 : { cellWidth: 100, halign: 'center' },
		},
	});

	doc.save( filename );
};
