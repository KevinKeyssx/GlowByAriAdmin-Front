import { downloadExcelSheet } from '$lib/utils/export-excel';
import type { ProductWithRelations } from '$lib/types/product';

export const exportProductsClientSideExcel = async (
	products : ProductWithRelations[],
	filename : string = 'productos-en-pantalla.xlsx'
): Promise<void> => {
	const rows: Record<string, string | number>[] = products.map( ( p: ProductWithRelations ) => {
		const stockTotal: number = ( p.variants || [] ).reduce(
			( sum: number, v ): number => sum + ( Number( v.stock ) || 0 ),
			0
		);
		const sizes: string = Array.from(
			new Set( ( p.variants || [] ).map( ( v ): string => v.size?.name || '' ).filter( Boolean ) )
		).join( ', ' ) || '-';
		const colors: string = Array.from(
			new Set( ( p.variants || [] ).map( ( v ): string => v.color?.name || v.color?.colorFamily || '' ).filter( Boolean ) )
		).join( ', ' ) || '-';

		return {
			slug          : p.slug,
			name          : p.name,
			gender        : p.gender,
			category      : p.category?.name || 'N/A',
			subcategory   : p.subcategory?.name || 'N/A',
			brand         : p.brand?.name || 'N/A',
			basePrice     : `$${ Number( p.basePrice ).toLocaleString( 'es-CL' ) }`,
			discountPrice : p.discountPrice ? `$${ Number( p.discountPrice ).toLocaleString( 'es-CL' ) }` : '-',
			stockTotal,
			sizes,
			colors,
			status        : p.isActive ? 'Activo' : 'Inactivo',
			createdAt     : new Date( p.createdAt ).toLocaleDateString( 'es-CL' ),
		};
	});

	await downloadExcelSheet(
		'Productos',
		[
			{ header : 'ID / Slug',          key : 'slug',          width : 26 },
			{ header : 'Nombre Prenda',      key : 'name',          width : 30 },
			{ header : 'Género',             key : 'gender',        width : 12 },
			{ header : 'Categoría',          key : 'category',      width : 18 },
			{ header : 'Subcategoría',       key : 'subcategory',   width : 18 },
			{ header : 'Marca',              key : 'brand',         width : 18 },
			{ header : 'Precio Base',        key : 'basePrice',     width : 14 },
			{ header : 'Precio Oferta',      key : 'discountPrice', width : 14 },
			{ header : 'Stock Total',        key : 'stockTotal',    width : 12 },
			{ header : 'Tallas Disponibles', key : 'sizes',         width : 18 },
			{ header : 'Colores',            key : 'colors',        width : 20 },
			{ header : 'Estado',             key : 'status',        width : 12 },
			{ header : 'Fecha Registro',     key : 'createdAt',     width : 15 },
		],
		rows,
		filename
	);
};

export const exportProductsClientSidePdf = async (
	products : ProductWithRelations[],
	filename : string = 'productos-en-pantalla.pdf'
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
	doc.text( 'GlowByAri - Catálogo de Productos (Vista en Pantalla)', 24, 30 );

	doc.setFontSize( 9 );
	doc.setTextColor( 107, 114, 128 );
	doc.text( `Exportado el: ${ new Date().toLocaleString( 'es-CL' ) } | Total: ${ products.length } prendas`, 24, 46 );

	const tableHeaders: string[] = [
		'Nombre Prenda',
		'Género',
		'Categoría',
		'Subcategoría',
		'Marca',
		'Precio Base',
		'Precio Oferta',
		'Stock',
		'Tallas',
		'Colores',
		'Estado',
	];

	const tableData: string[][] = products.map( ( p: ProductWithRelations ): string[] => {
		const stockTotal: number = ( p.variants || [] ).reduce(
			( sum: number, v ): number => sum + ( Number( v.stock ) || 0 ),
			0
		);
		const sizes: string = Array.from(
			new Set( ( p.variants || [] ).map( ( v ): string => v.size?.name || '' ).filter( Boolean ) )
		).join( ', ' ) || '-';
		const colors: string = Array.from(
			new Set( ( p.variants || [] ).map( ( v ): string => v.color?.name || v.color?.colorFamily || '' ).filter( Boolean ) )
		).join( ', ' ) || '-';

		return [
			p.name,
			p.gender,
			p.category?.name || 'N/A',
			p.subcategory?.name || 'N/A',
			p.brand?.name || 'N/A',
			`$${ Number( p.basePrice ).toLocaleString( 'es-CL' ) }`,
			p.discountPrice ? `$${ Number( p.discountPrice ).toLocaleString( 'es-CL' ) }` : '-',
			stockTotal.toString(),
			sizes,
			colors,
			p.isActive ? 'Activo' : 'Inactivo',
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
		margin             : { left : 20, right : 20 },
	});

	doc.save( filename );
};
