import { downloadExcelSheet } from '$lib/utils/export-excel';
import type { CategoryWithCounts, SubcategoryWithRelations } from '$lib/types/category';

export const exportCategoriesClientSideExcel = async (
	categories : CategoryWithCounts[],
	filename   : string = 'categorias-en-pantalla.xlsx'
): Promise<void> => {
	const rows: Record<string, string | number>[] = categories.map( ( cat: CategoryWithCounts ) => {
		const subNames: string = ( cat.subcategories || [] )
			.map( ( s ): string => s.name )
			.join( ', ' ) || '-';
		const totalProds: number = ( cat.subcategories || [] ).reduce(
			( sum: number, s ): number => sum + ( s._count?.products || 0 ),
			0
		);

		return {
			slug               : cat.slug,
			name               : cat.name,
			status             : cat.isActive ? 'Activo' : 'Inactivo',
			totalSubcategories : cat.subcategories?.length || 0,
			totalProducts      : totalProds,
			subcategoriesList  : subNames,
			createdAt          : new Date( cat.createdAt ).toLocaleDateString( 'es-CL' ),
		};
	});

	await downloadExcelSheet(
		'Categorías',
		[
			{ header : 'ID / Slug',             key : 'slug',               width : 24 },
			{ header : 'Nombre Categoría',      key : 'name',               width : 26 },
			{ header : 'Estado',                key : 'status',             width : 12 },
			{ header : 'Total Subcategorías',   key : 'totalSubcategories', width : 20 },
			{ header : 'Prendas Totales',       key : 'totalProducts',      width : 16 },
			{ header : 'Listado Subcategorías', key : 'subcategoriesList',  width : 40 },
			{ header : 'Fecha Registro',        key : 'createdAt',          width : 15 },
		],
		rows,
		filename
	);
};

export const exportCategoriesClientSidePdf = async (
	categories : CategoryWithCounts[],
	filename   : string = 'categorias-en-pantalla.pdf'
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
		margin             : { left : 24, right : 24 },
	});

	doc.save( filename );
};

export const exportSubcategoriesClientSideExcel = async (
	subcategories : SubcategoryWithRelations[],
	filename      : string = 'subcategorias-en-pantalla.xlsx'
): Promise<void> => {
	const rows: Record<string, string | number>[] = subcategories.map( ( sub: SubcategoryWithRelations ) => ({
		slug          : sub.slug,
		name          : sub.name,
		category      : sub.category?.name || 'N/A',
		status        : sub.isActive ? 'Activo' : 'Inactivo',
		totalProducts : sub._count?.products || 0,
		createdAt     : new Date( sub.createdAt ).toLocaleDateString( 'es-CL' ),
	}) );

	await downloadExcelSheet(
		'Subcategorías',
		[
			{ header : 'ID / Slug',           key : 'slug',          width : 24 },
			{ header : 'Nombre Subcategoría', key : 'name',          width : 26 },
			{ header : 'Categoría Padre',     key : 'category',      width : 22 },
			{ header : 'Estado',              key : 'status',        width : 12 },
			{ header : 'Total Prendas',       key : 'totalProducts', width : 14 },
			{ header : 'Fecha Registro',      key : 'createdAt',     width : 15 },
		],
		rows,
		filename
	);
};

export const exportSubcategoriesClientSidePdf = async (
	subcategories : SubcategoryWithRelations[],
	filename      : string = 'subcategorias-en-pantalla.pdf'
): Promise<void> => {
	const [ { default : jsPDF }, { default : autoTable } ] = await Promise.all([
		import( 'jspdf' ),
		import( 'jspdf-autotable' ),
	]);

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
		margin             : { left : 24, right : 24 },
	});

	doc.save( filename );
};
