import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CategoryWithCounts, SubcategoryWithRelations, Subcategory } from '$lib/types/category';

export const exportCategoriesClientSideExcel = (
	categories : CategoryWithCounts[],
	filename   : string = 'categorias-en-pantalla.xlsx'
): void => {
	const rows = categories.map( ( cat: CategoryWithCounts ) => {
		const subNames: string = ( cat.subcategories || [] )
			.map( ( s ): string => s.name )
			.join( ', ' ) || '-';
		const totalProds: number = ( cat.subcategories || [] ).reduce(
			( sum: number, s ): number => sum + ( s._count?.products || 0 ),
			0
		);

		return {
			'ID / Slug'             : cat.slug,
			'Nombre Categoría'      : cat.name,
			'Estado'                : cat.isActive ? 'Activo' : 'Inactivo',
			'Total Subcategorías'   : cat.subcategories?.length || 0,
			'Prendas Totales'       : totalProds,
			'Listado Subcategorías' : subNames,
			'Fecha Registro'        : new Date( cat.createdAt ).toLocaleDateString( 'es-CL' ),
		};
	});

	const worksheet = XLSX.utils.json_to_sheet( rows );
	const workbook = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet( workbook, worksheet, 'Categorías' );
	XLSX.writeFile( workbook, filename );
};

export const exportCategoriesClientSidePdf = (
	categories : CategoryWithCounts[],
	filename   : string = 'categorias-en-pantalla.pdf'
): void => {
	const doc = new jsPDF({
		orientation : 'landscape',
		unit        : 'pt',
		format      : 'a4',
	});

	doc.setFontSize( 16 );
	doc.setTextColor( 225, 29, 72 );
	doc.text( 'GlowByAri - Catálogo de Categorías y Subcategorías', 24, 30 );

	doc.setFontSize( 9 );
	doc.setTextColor( 107, 114, 128 );
	doc.text( `Exportado el: ${ new Date().toLocaleString( 'es-CL' ) } | Total: ${ categories.length } categorías`, 24, 46 );

	const tableHeaders: string[] = [
		'Nombre Categoría',
		'Slug',
		'Estado',
		'Subcats',
		'Prendas',
		'Subcategorías Asociadas',
		'Fecha Registro',
	];

	const tableData: string[][] = categories.map( ( cat: CategoryWithCounts ): string[] => {
		const subNames: string = ( cat.subcategories || [] )
			.map( ( s ): string => s.name )
			.join( ', ' ) || '-';
		const totalProds: number = ( cat.subcategories || [] ).reduce(
			( sum: number, s ): number => sum + ( s._count?.products || 0 ),
			0
		);

		return [
			cat.name,
			cat.slug,
			cat.isActive ? 'Activo' : 'Inactivo',
			( cat.subcategories?.length || 0 ).toString(),
			totalProds.toString(),
			subNames,
			new Date( cat.createdAt ).toLocaleDateString( 'es-CL' ),
		];
	});

	autoTable( doc, {
		startY             : 58,
		head               : [ tableHeaders ],
		body               : tableData,
		theme              : 'grid',
		headStyles         : {
			fillColor : [ 225, 29, 72 ],
			textColor : [ 255, 255, 255 ],
			fontStyle : 'bold',
			fontSize  : 8,
			halign    : 'center',
		},
		styles             : {
			fontSize    : 7,
			cellPadding : 4,
		},
		alternateRowStyles : {
			fillColor : [ 249, 250, 251 ],
		},
		margin             : { left: 24, right: 24 },
	});

	doc.save( filename );
};

export const exportSubcategoriesClientSideExcel = (
	subcategories : SubcategoryWithRelations[],
	filename      : string = 'subcategorias-en-pantalla.xlsx'
): void => {
	const rows = subcategories.map( ( sub: SubcategoryWithRelations ) => ({
		'ID / Slug'          : sub.slug,
		'Nombre Subcategoría' : sub.name,
		'Categoría Padre'    : sub.category?.name || 'N/A',
		'Estado'             : sub.isActive ? 'Activo' : 'Inactivo',
		'Total Prendas'      : sub._count?.products || 0,
		'Fecha Registro'     : new Date( sub.createdAt ).toLocaleDateString( 'es-CL' ),
	}) );

	const worksheet = XLSX.utils.json_to_sheet( rows );
	const workbook = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet( workbook, worksheet, 'Subcategorías' );
	XLSX.writeFile( workbook, filename );
};

export const exportSubcategoriesClientSidePdf = (
	subcategories : SubcategoryWithRelations[],
	filename      : string = 'subcategorias-en-pantalla.pdf'
): void => {
	const doc = new jsPDF({
		orientation : 'portrait',
		unit        : 'pt',
		format      : 'a4',
	});

	doc.setFontSize( 15 );
	doc.setTextColor( 225, 29, 72 );
	doc.text( 'GlowByAri - Catálogo de Subcategorías', 24, 30 );

	doc.setFontSize( 9 );
	doc.setTextColor( 107, 114, 128 );
	doc.text( `Exportado el: ${ new Date().toLocaleString( 'es-CL' ) } | Total: ${ subcategories.length } subcategorías`, 24, 46 );

	const tableHeaders: string[] = [
		'Nombre Subcategoría',
		'Slug',
		'Categoría Padre',
		'Estado',
		'Prendas',
		'Fecha Registro',
	];

	const tableData: string[][] = subcategories.map( ( sub: SubcategoryWithRelations ): string[] => [
		sub.name,
		sub.slug,
		sub.category?.name || 'N/A',
		sub.isActive ? 'Activo' : 'Inactivo',
		( sub._count?.products || 0 ).toString(),
		new Date( sub.createdAt ).toLocaleDateString( 'es-CL' ),
	] );

	autoTable( doc, {
		startY             : 58,
		head               : [ tableHeaders ],
		body               : tableData,
		theme              : 'grid',
		headStyles         : {
			fillColor : [ 225, 29, 72 ],
			textColor : [ 255, 255, 255 ],
			fontStyle : 'bold',
			fontSize  : 8,
			halign    : 'center',
		},
		styles             : {
			fontSize    : 7,
			cellPadding : 4,
		},
		alternateRowStyles : {
			fillColor : [ 249, 250, 251 ],
		},
		margin             : { left: 24, right: 24 },
	});

	doc.save( filename );
};
