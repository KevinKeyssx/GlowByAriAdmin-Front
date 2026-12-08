import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ProductWithRelations } from '$lib/types/product';

export const exportProductsClientSideExcel = (
	products : ProductWithRelations[],
	filename : string = 'productos-en-pantalla.xlsx'
): void => {
	const rows = products.map( ( p: ProductWithRelations ) => {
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
			'ID / Slug'          : p.slug,
			'Nombre Prenda'      : p.name,
			'Género'             : p.gender,
			'Categoría'          : p.category?.name || 'N/A',
			'Subcategoría'       : p.subcategory?.name || 'N/A',
			'Marca'              : p.brand?.name || 'N/A',
			'Precio Base'        : `$${ Number( p.basePrice ).toLocaleString( 'es-CL' ) }`,
			'Precio Oferta'      : p.discountPrice ? `$${ Number( p.discountPrice ).toLocaleString( 'es-CL' ) }` : '-',
			'Stock Total'        : stockTotal,
			'Tallas Disponibles' : sizes,
			'Colores'            : colors,
			'Estado'             : p.isActive ? 'Activo' : 'Inactivo',
			'Fecha Registro'     : new Date( p.createdAt ).toLocaleDateString( 'es-CL' ),
		};
	});

	const worksheet = XLSX.utils.json_to_sheet( rows );
	const workbook = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet( workbook, worksheet, 'Productos' );
	XLSX.writeFile( workbook, filename );
};

export const exportProductsClientSidePdf = (
	products : ProductWithRelations[],
	filename : string = 'productos-en-pantalla.pdf'
): void => {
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
		margin             : { left: 20, right: 20 },
	});

	doc.save( filename );
};
