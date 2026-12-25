export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      abonos: {
        Row: {
          cliente_id: string | null
          cobrador_id: string | null
          created_at: string
          credito_id: string
          fecha: string
          id: string
          medio_pago: string | null
          monto: number
          organization_id: string
          referencia_pago: string | null
          ruta_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          cobrador_id?: string | null
          created_at?: string
          credito_id: string
          fecha?: string
          id?: string
          medio_pago?: string | null
          monto?: number
          organization_id?: string
          referencia_pago?: string | null
          ruta_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          cobrador_id?: string | null
          created_at?: string
          credito_id?: string
          fecha?: string
          id?: string
          medio_pago?: string | null
          monto?: number
          organization_id?: string
          referencia_pago?: string | null
          ruta_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "abonos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abonos_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "creditos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abonos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abonos_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          accion: string
          detalle: Json | null
          entidad: string | null
          fecha: string
          id: string
          organization_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          accion: string
          detalle?: Json | null
          entidad?: string | null
          fecha?: string
          id?: string
          organization_id?: string
          usuario_id?: string | null
        }
        Update: {
          accion?: string
          detalle?: Json | null
          entidad?: string | null
          fecha?: string
          id?: string
          organization_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      cargas_camion: {
        Row: {
          cerrada_en: string | null
          created_at: string
          estado: string
          fecha: string
          finalizada_en: string | null
          finalizada_por: string | null
          id: string
          nota_finalizacion: string | null
          notas: string | null
          organization_id: string
          ruta_id: string
          updated_at: string
          vehiculo: string
          vendedor_id: string
        }
        ComputedFields: never
        Insert: {
          cerrada_en?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          finalizada_en?: string | null
          finalizada_por?: string | null
          id?: string
          nota_finalizacion?: string | null
          notas?: string | null
          organization_id?: string
          ruta_id: string
          updated_at?: string
          vehiculo?: string
          vendedor_id: string
        }
        Update: {
          cerrada_en?: string | null
          created_at?: string
          estado?: string
          fecha?: string
          finalizada_en?: string | null
          finalizada_por?: string | null
          id?: string
          nota_finalizacion?: string | null
          notas?: string | null
          organization_id?: string
          ruta_id?: string
          updated_at?: string
          vehiculo?: string
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cargas_camion_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargas_camion_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      cargas_camion_detalle: {
        Row: {
          carga_id: string
          costo_unitario: number | null
          devuelto: number
          extra: number
          id: string
          merma: number
          nombre_producto: string
          organization_id: string
          preventa: number
          producto_id: string
          regalia: number
          vendido: number
        }
        ComputedFields: never
        Insert: {
          carga_id: string
          costo_unitario?: number | null
          devuelto?: number
          extra?: number
          id?: string
          merma?: number
          nombre_producto: string
          organization_id?: string
          preventa?: number
          producto_id: string
          regalia?: number
          vendido?: number
        }
        Update: {
          carga_id?: string
          costo_unitario?: number | null
          devuelto?: number
          extra?: number
          id?: string
          merma?: number
          nombre_producto?: string
          organization_id?: string
          preventa?: number
          producto_id?: string
          regalia?: number
          vendido?: number
        }
        Relationships: [
          {
            foreignKeyName: "cargas_camion_detalle_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas_camion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargas_camion_detalle_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargas_camion_detalle_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
      cargas_camion_equipo: {
        Row: {
          carga_id: string
          created_at: string
          id: string
          nombre: string
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carga_id: string
          created_at?: string
          id?: string
          nombre?: string
          organization_id?: string
          user_id: string
        }
        Update: {
          carga_id?: string
          created_at?: string
          id?: string
          nombre?: string
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cargas_camion_equipo_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas_camion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cargas_camion_equipo_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogo_opciones: {
        Row: {
          activo: boolean
          catalogo: string
          codigo: string
          created_at: string
          descripcion: string | null
          etiqueta: string
          id: string
          orden: number
          organization_id: string
          predeterminado: boolean
          protegido: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          catalogo: string
          codigo: string
          created_at?: string
          descripcion?: string | null
          etiqueta: string
          id?: string
          orden?: number
          organization_id?: string
          predeterminado?: boolean
          protegido?: boolean
          updated_at?: string
        }
        Update: {
          activo?: boolean
          catalogo?: string
          codigo?: string
          created_at?: string
          descripcion?: string | null
          etiqueta?: string
          id?: string
          orden?: number
          organization_id?: string
          predeterminado?: boolean
          protegido?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalogo_opciones_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          id: string
          nombre: string
          orden: number
          organization_id: string
          predeterminado: boolean
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre: string
          orden?: number
          organization_id?: string
          predeterminado?: boolean
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre?: string
          orden?: number
          organization_id?: string
          predeterminado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "categorias_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias_gasto: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          id: string
          nombre: string
          orden: number
          organization_id: string
          predeterminado: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre: string
          orden?: number
          organization_id?: string
          predeterminado?: boolean
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          id?: string
          nombre?: string
          orden?: number
          organization_id?: string
          predeterminado?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categorias_gasto_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      cierres_ruta: {
        Row: {
          carga_id: string | null
          contado: number
          created_at: string
          credito: number
          credito_id: string | null
          diferencia: number
          fecha: string
          id: string
          notas: string | null
          organization_id: string
          ruta_id: string
          total_vendido: number
          usuario_id: string | null
          venta_id: string | null
        }
        ComputedFields: never
        Insert: {
          carga_id?: string | null
          contado: number
          created_at?: string
          credito: number
          credito_id?: string | null
          diferencia: number
          fecha?: string
          id?: string
          notas?: string | null
          organization_id?: string
          ruta_id: string
          total_vendido: number
          usuario_id?: string | null
          venta_id?: string | null
        }
        Update: {
          carga_id?: string | null
          contado?: number
          created_at?: string
          credito?: number
          credito_id?: string | null
          diferencia?: number
          fecha?: string
          id?: string
          notas?: string | null
          organization_id?: string
          ruta_id?: string
          total_vendido?: number
          usuario_id?: string | null
          venta_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cierres_ruta_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas_camion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierres_ruta_credito_id_fkey"
            columns: ["credito_id"]
            isOneToOne: false
            referencedRelation: "creditos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierres_ruta_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierres_ruta_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cierres_ruta_venta_id_fkey"
            columns: ["venta_id"]
            isOneToOne: false
            referencedRelation: "ventas"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_rutas: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          orden: number
          organization_id: string
          ruta_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          orden?: number
          organization_id?: string
          ruta_id: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          orden?: number
          organization_id?: string
          ruta_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cliente_rutas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_rutas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_rutas_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          activo: boolean
          canton: string | null
          correo_fe: string | null
          creado_por: string | null
          creado_por_nombre: string | null
          created_at: string
          direccion: string | null
          distrito: string | null
          foto_url: string | null
          id: string
          identificacion: string | null
          latitud: number | null
          lista_precio_id: string | null
          longitud: number | null
          nombre: string
          organization_id: string
          provincia: string | null
          referencia: string | null
          ruta_id: string | null
          telefono: string | null
          tipo_identificacion: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          canton?: string | null
          correo_fe?: string | null
          creado_por?: string | null
          creado_por_nombre?: string | null
          created_at?: string
          direccion?: string | null
          distrito?: string | null
          foto_url?: string | null
          id?: string
          identificacion?: string | null
          latitud?: number | null
          lista_precio_id?: string | null
          longitud?: number | null
          nombre: string
          organization_id?: string
          provincia?: string | null
          referencia?: string | null
          ruta_id?: string | null
          telefono?: string | null
          tipo_identificacion?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          canton?: string | null
          correo_fe?: string | null
          creado_por?: string | null
          creado_por_nombre?: string | null
          created_at?: string
          direccion?: string | null
          distrito?: string | null
          foto_url?: string | null
          id?: string
          identificacion?: string | null
          latitud?: number | null
          lista_precio_id?: string | null
          longitud?: number | null
          nombre?: string
          organization_id?: string
          provincia?: string | null
          referencia?: string | null
          ruta_id?: string | null
          telefono?: string | null
          tipo_identificacion?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_lista_empresa_fk"
            columns: ["organization_id", "lista_precio_id"]
            isOneToOne: false
            referencedRelation: "listas_precios"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "clientes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      config_fiscal: {
        Row: {
          actividad_economica: string
          activo: boolean
          ambiente: string
          canton: string | null
          correo: string | null
          distrito: string | null
          identificacion: string
          logo_data: string | null
          nombre_comercial: string | null
          nombre_fiscal: string
          organization_id: string
          otras_senas: string | null
          pie_reportes: string | null
          provincia: string | null
          sitio_web: string | null
          sucursal: string
          telefono: string | null
          terminal: string
          tipo_identificacion: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actividad_economica?: string
          activo?: boolean
          ambiente?: string
          canton?: string | null
          correo?: string | null
          distrito?: string | null
          identificacion?: string
          logo_data?: string | null
          nombre_comercial?: string | null
          nombre_fiscal?: string
          organization_id?: string
          otras_senas?: string | null
          pie_reportes?: string | null
          provincia?: string | null
          sitio_web?: string | null
          sucursal?: string
          telefono?: string | null
          terminal?: string
          tipo_identificacion?: string
          updated_at?: string
        }
        Update: {
          actividad_economica?: string
          activo?: boolean
          ambiente?: string
          canton?: string | null
          correo?: string | null
          distrito?: string | null
          identificacion?: string
          logo_data?: string | null
          nombre_comercial?: string | null
          nombre_fiscal?: string
          organization_id?: string
          otras_senas?: string | null
          pie_reportes?: string | null
          provincia?: string | null
          sitio_web?: string | null
          sucursal?: string
          telefono?: string | null
          terminal?: string
          tipo_identificacion?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "config_fiscal_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      creditos: {
        Row: {
          cliente_id: string | null
          created_at: string
          estado: Database["public"]["Enums"]["estado_credito"]
          fecha: string
          fecha_limite: string | null
          id: string
          monto: number
          organization_id: string
          ruta_id: string | null
          saldo: number
          updated_at: string
          venta_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_credito"]
          fecha?: string
          fecha_limite?: string | null
          id?: string
          monto?: number
          organization_id?: string
          ruta_id?: string | null
          saldo?: number
          updated_at?: string
          venta_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          estado?: Database["public"]["Enums"]["estado_credito"]
          fecha?: string
          fecha_limite?: string | null
          id?: string
          monto?: number
          organization_id?: string
          ruta_id?: string | null
          saldo?: number
          updated_at?: string
          venta_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "creditos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creditos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creditos_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "creditos_venta_id_fkey"
            columns: ["venta_id"]
            isOneToOne: false
            referencedRelation: "ventas"
            referencedColumns: ["id"]
          },
        ]
      }
      cuentas_por_pagar: {
        Row: {
          cancelada_en: string | null
          cantidad: number
          condicion: string
          created_at: string
          estado: string
          fecha: string
          id: string
          monto: number
          notas: string | null
          numero_factura: string | null
          organization_id: string
          pagado: number
          producto: string
          proveedor: string
          unidad: string
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancelada_en?: string | null
          cantidad?: number
          condicion?: string
          created_at?: string
          estado?: string
          fecha?: string
          id?: string
          monto: number
          notas?: string | null
          numero_factura?: string | null
          organization_id?: string
          pagado?: number
          producto: string
          proveedor: string
          unidad?: string
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          cancelada_en?: string | null
          cantidad?: number
          condicion?: string
          created_at?: string
          estado?: string
          fecha?: string
          id?: string
          monto?: number
          notas?: string | null
          numero_factura?: string | null
          organization_id?: string
          pagado?: number
          producto?: string
          proveedor?: string
          unidad?: string
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cuentas_por_pagar_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      detalle_ventas: {
        Row: {
          cantidad: number
          costo_unitario: number | null
          es_regalia: boolean
          id: string
          modificado_en: string | null
          modificado_por: string | null
          motivo_modificacion: string | null
          nombre_producto: string
          organization_id: string
          precio_modificado: boolean
          precio_original: number | null
          precio_unitario: number
          producto_id: string | null
          total_linea: number
          venta_id: string
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          costo_unitario?: number | null
          es_regalia?: boolean
          id?: string
          modificado_en?: string | null
          modificado_por?: string | null
          motivo_modificacion?: string | null
          nombre_producto: string
          organization_id?: string
          precio_modificado?: boolean
          precio_original?: number | null
          precio_unitario?: number
          producto_id?: string | null
          total_linea?: number
          venta_id: string
        }
        Update: {
          cantidad?: number
          costo_unitario?: number | null
          es_regalia?: boolean
          id?: string
          modificado_en?: string | null
          modificado_por?: string | null
          motivo_modificacion?: string | null
          nombre_producto?: string
          organization_id?: string
          precio_modificado?: boolean
          precio_original?: number | null
          precio_unitario?: number
          producto_id?: string | null
          total_linea?: number
          venta_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "detalle_ventas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "detalle_ventas_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "detalle_ventas_venta_id_fkey"
            columns: ["venta_id"]
            isOneToOne: false
            referencedRelation: "ventas"
            referencedColumns: ["id"]
          },
        ]
      }
      devoluciones: {
        Row: {
          aplicado_credito: number
          cliente_id: string | null
          created_at: string
          fecha: string
          id: string
          notas: string | null
          organization_id: string
          ruta_id: string | null
          tipo: string
          total: number
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          aplicado_credito?: number
          cliente_id?: string | null
          created_at?: string
          fecha?: string
          id?: string
          notas?: string | null
          organization_id?: string
          ruta_id?: string | null
          tipo?: string
          total?: number
          usuario_id?: string | null
        }
        Update: {
          aplicado_credito?: number
          cliente_id?: string | null
          created_at?: string
          fecha?: string
          id?: string
          notas?: string | null
          organization_id?: string
          ruta_id?: string | null
          tipo?: string
          total?: number
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "devoluciones_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devoluciones_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devoluciones_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      devoluciones_detalle: {
        Row: {
          cantidad: number
          destino: string
          devolucion_id: string
          id: string
          motivo: string
          nombre_producto: string
          organization_id: string
          precio_unitario: number
          producto_id: string | null
        }
        ComputedFields: never
        Insert: {
          cantidad: number
          destino: string
          devolucion_id: string
          id?: string
          motivo: string
          nombre_producto: string
          organization_id?: string
          precio_unitario?: number
          producto_id?: string | null
        }
        Update: {
          cantidad?: number
          destino?: string
          devolucion_id?: string
          id?: string
          motivo?: string
          nombre_producto?: string
          organization_id?: string
          precio_unitario?: number
          producto_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "devoluciones_detalle_devolucion_id_fkey"
            columns: ["devolucion_id"]
            isOneToOne: false
            referencedRelation: "devoluciones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devoluciones_detalle_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devoluciones_detalle_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
      evidencias: {
        Row: {
          capturada_en: string
          created_at: string
          device_id: string
          entidad: string
          entidad_id: string
          id: string
          latitud: number | null
          longitud: number | null
          mime_type: string
          nombre_archivo: string
          organization_id: string
          sha256: string
          storage_path: string
          tamano: number
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          capturada_en: string
          created_at?: string
          device_id: string
          entidad: string
          entidad_id: string
          id: string
          latitud?: number | null
          longitud?: number | null
          mime_type: string
          nombre_archivo: string
          organization_id?: string
          sha256: string
          storage_path: string
          tamano: number
          usuario_id: string
        }
        Update: {
          capturada_en?: string
          created_at?: string
          device_id?: string
          entidad?: string
          entidad_id?: string
          id?: string
          latitud?: number | null
          longitud?: number | null
          mime_type?: string
          nombre_archivo?: string
          organization_id?: string
          sha256?: string
          storage_path?: string
          tamano?: number
          usuario_id?: string
        }
        Relationships: []
      }
      facturas_eliminadas: {
        Row: {
          cliente_id: string | null
          cliente_nombre: string | null
          datos: NonNullable<Json>
          eliminada_en: string
          eliminada_por: string | null
          eliminada_por_nombre: string | null
          fecha_venta: string | null
          id: string
          metodo_pago: string | null
          motivo: string
          organization_id: string
          ruta_id: string | null
          ruta_nombre: string | null
          total: number
          venta_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          cliente_nombre?: string | null
          datos: NonNullable<Json>
          eliminada_en?: string
          eliminada_por?: string | null
          eliminada_por_nombre?: string | null
          fecha_venta?: string | null
          id?: string
          metodo_pago?: string | null
          motivo: string
          organization_id?: string
          ruta_id?: string | null
          ruta_nombre?: string | null
          total?: number
          venta_id: string
        }
        Update: {
          cliente_id?: string | null
          cliente_nombre?: string | null
          datos?: NonNullable<Json>
          eliminada_en?: string
          eliminada_por?: string | null
          eliminada_por_nombre?: string | null
          fecha_venta?: string | null
          id?: string
          metodo_pago?: string | null
          motivo?: string
          organization_id?: string
          ruta_id?: string | null
          ruta_nombre?: string | null
          total?: number
          venta_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "facturas_eliminadas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      finca_gastos: {
        Row: {
          categoria: string
          created_at: string
          descripcion: string | null
          fecha: string
          id: string
          monto: number
          organization_id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          descripcion?: string | null
          fecha?: string
          id?: string
          monto: number
          organization_id?: string
          usuario_id?: string | null
        }
        Update: {
          categoria?: string
          created_at?: string
          descripcion?: string | null
          fecha?: string
          id?: string
          monto?: number
          organization_id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "finca_gastos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      finca_produccion: {
        Row: {
          cantidad: number
          created_at: string
          fecha: string
          id: string
          organization_id: string
          precio_unitario: number
          producto_id: string
        }
        ComputedFields: never
        Insert: {
          cantidad: number
          created_at?: string
          fecha?: string
          id?: string
          organization_id?: string
          precio_unitario: number
          producto_id: string
        }
        Update: {
          cantidad?: number
          created_at?: string
          fecha?: string
          id?: string
          organization_id?: string
          precio_unitario?: number
          producto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "finca_produccion_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finca_produccion_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "finca_productos"
            referencedColumns: ["id"]
          },
        ]
      }
      finca_productos: {
        Row: {
          activo: boolean
          created_at: string
          id: string
          nombre: string
          orden: number
          organization_id: string
          precio: number
          unidad: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          id?: string
          nombre: string
          orden?: number
          organization_id?: string
          precio?: number
          unidad?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          id?: string
          nombre?: string
          orden?: number
          organization_id?: string
          precio?: number
          unidad?: string
        }
        Relationships: [
          {
            foreignKeyName: "finca_productos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      gastos: {
        Row: {
          categoria: string
          created_at: string
          descripcion: string | null
          fecha: string
          id: string
          monto: number
          organization_id: string
          ruta_id: string | null
          updated_at: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          created_at?: string
          descripcion?: string | null
          fecha?: string
          id?: string
          monto?: number
          organization_id?: string
          ruta_id?: string | null
          updated_at?: string
          usuario_id?: string | null
        }
        Update: {
          categoria?: string
          created_at?: string
          descripcion?: string | null
          fecha?: string
          id?: string
          monto?: number
          organization_id?: string
          ruta_id?: string | null
          updated_at?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gastos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gastos_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      listas_precios: {
        Row: {
          activo: boolean
          created_at: string
          descripcion: string | null
          fecha_fin: string | null
          fecha_inicio: string | null
          id: string
          nombre: string
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          nombre: string
          organization_id?: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          descripcion?: string | null
          fecha_fin?: string | null
          fecha_inicio?: string | null
          id?: string
          nombre?: string
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listas_precios_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      movimientos_inventario: {
        Row: {
          cantidad: number
          fecha: string
          id: string
          motivo: string | null
          organization_id: string
          producto_id: string
          tipo: Database["public"]["Enums"]["tipo_movimiento"]
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          cantidad?: number
          fecha?: string
          id?: string
          motivo?: string | null
          organization_id?: string
          producto_id: string
          tipo: Database["public"]["Enums"]["tipo_movimiento"]
          usuario_id?: string | null
        }
        Update: {
          cantidad?: number
          fecha?: string
          id?: string
          motivo?: string | null
          organization_id?: string
          producto_id?: string
          tipo?: Database["public"]["Enums"]["tipo_movimiento"]
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimientos_inventario_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_inventario_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
      orden_ruta_aprendido: {
        Row: {
          actualizado_en: string
          cliente_id: string
          created_at: string
          id: string
          organization_id: string
          posicion: number
          ruta_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          cliente_id: string
          created_at?: string
          id?: string
          organization_id?: string
          posicion?: number
          ruta_id: string
        }
        Update: {
          actualizado_en?: string
          cliente_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          posicion?: number
          ruta_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orden_ruta_aprendido_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_ruta_aprendido_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orden_ruta_aprendido_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          created_at: string
          es_predeterminada: boolean
          estado: string
          id: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          es_predeterminada?: boolean
          estado?: string
          id?: string
          organization_id: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          es_predeterminada?: boolean
          estado?: string
          id?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          codigo: string
          created_at: string
          estado: string
          id: string
          nombre: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          created_at?: string
          estado?: string
          id?: string
          nombre: string
          updated_at?: string
        }
        Update: {
          codigo?: string
          created_at?: string
          estado?: string
          id?: string
          nombre?: string
          updated_at?: string
        }
        Relationships: []
      }
      pagos_cuentas_por_pagar: {
        Row: {
          created_at: string
          cuenta_id: string
          fecha: string
          id: string
          medio_pago: string | null
          monto: number
          organization_id: string
          referencia: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cuenta_id: string
          fecha?: string
          id?: string
          medio_pago?: string | null
          monto: number
          organization_id?: string
          referencia?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          cuenta_id?: string
          fecha?: string
          id?: string
          medio_pago?: string | null
          monto?: number
          organization_id?: string
          referencia?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pagos_cuentas_por_pagar_cuenta_id_fkey"
            columns: ["cuenta_id"]
            isOneToOne: false
            referencedRelation: "cuentas_por_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagos_cuentas_por_pagar_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos: {
        Row: {
          cancelado_en: string | null
          cancelado_por: string | null
          carga_id: string | null
          cliente_id: string
          created_at: string
          estado: string
          fecha_entrega: string
          id: string
          motivo_cancelacion: string | null
          notas: string | null
          organization_id: string
          ruta_id: string | null
          total: number
          updated_at: string
          usuario_id: string | null
          venta_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancelado_en?: string | null
          cancelado_por?: string | null
          carga_id?: string | null
          cliente_id: string
          created_at?: string
          estado?: string
          fecha_entrega: string
          id?: string
          motivo_cancelacion?: string | null
          notas?: string | null
          organization_id?: string
          ruta_id?: string | null
          total?: number
          updated_at?: string
          usuario_id?: string | null
          venta_id?: string | null
        }
        Update: {
          cancelado_en?: string | null
          cancelado_por?: string | null
          carga_id?: string | null
          cliente_id?: string
          created_at?: string
          estado?: string
          fecha_entrega?: string
          id?: string
          motivo_cancelacion?: string | null
          notas?: string | null
          organization_id?: string
          ruta_id?: string | null
          total?: number
          updated_at?: string
          usuario_id?: string | null
          venta_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas_camion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_venta_id_fkey"
            columns: ["venta_id"]
            isOneToOne: false
            referencedRelation: "ventas"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_detalle: {
        Row: {
          cantidad: number
          id: string
          motivo_modificacion: string | null
          nombre_producto: string
          organization_id: string
          pedido_id: string
          precio_original: number | null
          precio_unitario: number
          producto_id: string
        }
        ComputedFields: never
        Insert: {
          cantidad: number
          id?: string
          motivo_modificacion?: string | null
          nombre_producto: string
          organization_id?: string
          pedido_id: string
          precio_original?: number | null
          precio_unitario: number
          producto_id: string
        }
        Update: {
          cantidad?: number
          id?: string
          motivo_modificacion?: string | null
          nombre_producto?: string
          organization_id?: string
          pedido_id?: string
          precio_original?: number | null
          precio_unitario?: number
          producto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_detalle_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_detalle_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_detalle_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          organizacion_activa: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organizacion_activa?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          organizacion_activa?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_admins_organizacion_activa_fkey"
            columns: ["organizacion_activa"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_cajas: {
        Row: {
          apertura: string
          carga_id: string | null
          cierre: string | null
          diferencia: number | null
          efectivo_contado: number | null
          estado: string
          fondo: number
          id: string
          lista_id: string | null
          modalidad: string
          nombre: string
          organization_id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          apertura?: string
          carga_id?: string | null
          cierre?: string | null
          diferencia?: number | null
          efectivo_contado?: number | null
          estado?: string
          fondo?: number
          id?: string
          lista_id?: string | null
          modalidad?: string
          nombre: string
          organization_id?: string
          usuario_id?: string
        }
        Update: {
          apertura?: string
          carga_id?: string | null
          cierre?: string | null
          diferencia?: number | null
          efectivo_contado?: number | null
          estado?: string
          fondo?: number
          id?: string
          lista_id?: string | null
          modalidad?: string
          nombre?: string
          organization_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_cajas_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas_camion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_cajas_lista_id_fkey"
            columns: ["lista_id"]
            isOneToOne: false
            referencedRelation: "listas_precios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_cajas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      precios_especiales: {
        Row: {
          activo: boolean
          cliente_id: string
          creado_por: string | null
          created_at: string
          fecha_fin: string | null
          fecha_inicio: string
          id: string
          modificado_por: string | null
          organization_id: string
          precio: number
          producto_id: string
          ruta_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          cliente_id: string
          creado_por?: string | null
          created_at?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id?: string
          modificado_por?: string | null
          organization_id?: string
          precio: number
          producto_id: string
          ruta_id?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          cliente_id?: string
          creado_por?: string | null
          created_at?: string
          fecha_fin?: string | null
          fecha_inicio?: string
          id?: string
          modificado_por?: string | null
          organization_id?: string
          precio?: number
          producto_id?: string
          ruta_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "precios_especiales_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precios_especiales_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precios_especiales_producto_id_fkey"
            columns: ["producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precios_especiales_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
      precios_productos: {
        Row: {
          costo: number | null
          id: string
          lista_id: string
          organization_id: string
          precio: number
          producto_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          costo?: number | null
          id?: string
          lista_id: string
          organization_id?: string
          precio: number
          producto_id: string
          updated_at?: string
        }
        Update: {
          costo?: number | null
          id?: string
          lista_id?: string
          organization_id?: string
          precio?: number
          producto_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "precios_productos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precios_productos_organization_id_lista_id_fkey"
            columns: ["organization_id", "lista_id"]
            isOneToOne: false
            referencedRelation: "listas_precios"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "precios_productos_organization_id_producto_id_fkey"
            columns: ["organization_id", "producto_id"]
            isOneToOne: false
            referencedRelation: "productos"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      productos: {
        Row: {
          activo: boolean
          cabys: string | null
          categoria_id: string | null
          codigo: string
          codigo_barras: string | null
          costo: number
          created_at: string
          existencia: number
          existencia_minima: number
          id: string
          nombre: string
          orden: number
          organization_id: string
          precio: number
          tarifa_iva: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          cabys?: string | null
          categoria_id?: string | null
          codigo: string
          codigo_barras?: string | null
          costo?: number
          created_at?: string
          existencia?: number
          existencia_minima?: number
          id?: string
          nombre: string
          orden?: number
          organization_id?: string
          precio?: number
          tarifa_iva?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          cabys?: string | null
          categoria_id?: string | null
          codigo?: string
          codigo_barras?: string | null
          costo?: number
          created_at?: string
          existencia?: number
          existencia_minima?: number
          id?: string
          nombre?: string
          orden?: number
          organization_id?: string
          precio?: number
          tarifa_iva?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "productos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "productos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          nombre: string
          ruta_default: string | null
          telefono: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          nombre?: string
          ruta_default?: string | null
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nombre?: string
          ruta_default?: string | null
          telefono?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      proveedores: {
        Row: {
          activo: boolean
          correo: string | null
          created_at: string
          id: string
          identificacion: string | null
          nombre: string
          orden: number
          organization_id: string
          telefono: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          correo?: string | null
          created_at?: string
          id?: string
          identificacion?: string | null
          nombre: string
          orden?: number
          organization_id?: string
          telefono?: string | null
          updated_at?: string
        }
        Update: {
          activo?: boolean
          correo?: string | null
          created_at?: string
          id?: string
          identificacion?: string | null
          nombre?: string
          orden?: number
          organization_id?: string
          telefono?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proveedores_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      rutas: {
        Row: {
          activo: boolean
          created_at: string
          dia: string | null
          id: string
          lista_precio_id: string | null
          nombre: string
          orden: number
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          created_at?: string
          dia?: string | null
          id?: string
          lista_precio_id?: string | null
          nombre: string
          orden?: number
          organization_id?: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          dia?: string | null
          id?: string
          lista_precio_id?: string | null
          nombre?: string
          orden?: number
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutas_lista_precio_id_fkey"
            columns: ["lista_precio_id"]
            isOneToOne: false
            referencedRelation: "listas_precios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_conflicts: {
        Row: {
          conflict_type: string
          created_at: string
          device_id: string
          entity: string
          entity_id: string
          id: string
          local_data: NonNullable<Json>
          operation_id: string
          organization_id: string
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          server_data: Json | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conflict_type: string
          created_at?: string
          device_id: string
          entity: string
          entity_id: string
          id?: string
          local_data: NonNullable<Json>
          operation_id: string
          organization_id?: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          server_data?: Json | null
          status?: string
          user_id: string
        }
        Update: {
          conflict_type?: string
          created_at?: string
          device_id?: string
          entity?: string
          entity_id?: string
          id?: string
          local_data?: NonNullable<Json>
          operation_id?: string
          organization_id?: string
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          server_data?: Json | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      telegram_clientes: {
        Row: {
          activo: boolean
          chat_id: number | null
          cliente_id: string
          created_at: string
          id: string
          organization_id: string
          telegram_nombre: string | null
          vinculado_en: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          chat_id?: number | null
          cliente_id: string
          created_at?: string
          id?: string
          organization_id?: string
          telegram_nombre?: string | null
          vinculado_en?: string | null
        }
        Update: {
          activo?: boolean
          chat_id?: number | null
          cliente_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          telegram_nombre?: string | null
          vinculado_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "telegram_clientes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telegram_clientes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_codigos: {
        Row: {
          cliente_id: string
          consumed_at: string | null
          created_at: string
          created_by: string
          expires_at: string
          id: string
          organization_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          consumed_at?: string | null
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          organization_id: string
          token_hash: string
        }
        Update: {
          cliente_id?: string
          consumed_at?: string | null
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          organization_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_codigos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telegram_codigos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_mensajes: {
        Row: {
          cliente_id: string
          created_at: string
          dedupe_key: string | null
          direccion: string
          error: string | null
          estado: string
          id: string
          organization_id: string
          telegram_message_id: number | null
          telegram_update_id: number | null
          texto: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          dedupe_key?: string | null
          direccion: string
          error?: string | null
          estado?: string
          id?: string
          organization_id?: string
          telegram_message_id?: number | null
          telegram_update_id?: number | null
          texto: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          dedupe_key?: string | null
          direccion?: string
          error?: string | null
          estado?: string
          id?: string
          organization_id?: string
          telegram_message_id?: number | null
          telegram_update_id?: number | null
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_mensajes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telegram_mensajes_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_updates: {
        Row: {
          created_at: string
          update_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          update_id: number
        }
        Update: {
          created_at?: string
          update_id?: number
        }
        Relationships: []
      }
      user_active_sessions: {
        Row: {
          created_at: string
          device_token: string
          tipo_dispositivo: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_token: string
          tipo_dispositivo: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          device_token?: string
          tipo_dispositivo?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      ventas: {
        Row: {
          carga_id: string | null
          cliente_id: string | null
          created_at: string
          descuento: number
          fecha: string
          id: string
          latitud: number | null
          longitud: number | null
          medio_pago: string | null
          metodo_pago: Database["public"]["Enums"]["metodo_pago"]
          organization_id: string
          pos_caja_id: string | null
          pos_datos: Json | null
          referencia_pago: string | null
          ruta_id: string | null
          subtotal: number
          total: number
          vendedor_id: string | null
        }
        ComputedFields: never
        Insert: {
          carga_id?: string | null
          cliente_id?: string | null
          created_at?: string
          descuento?: number
          fecha?: string
          id?: string
          latitud?: number | null
          longitud?: number | null
          medio_pago?: string | null
          metodo_pago?: Database["public"]["Enums"]["metodo_pago"]
          organization_id?: string
          pos_caja_id?: string | null
          pos_datos?: Json | null
          referencia_pago?: string | null
          ruta_id?: string | null
          subtotal?: number
          total?: number
          vendedor_id?: string | null
        }
        Update: {
          carga_id?: string | null
          cliente_id?: string | null
          created_at?: string
          descuento?: number
          fecha?: string
          id?: string
          latitud?: number | null
          longitud?: number | null
          medio_pago?: string | null
          metodo_pago?: Database["public"]["Enums"]["metodo_pago"]
          organization_id?: string
          pos_caja_id?: string | null
          pos_datos?: Json | null
          referencia_pago?: string | null
          ruta_id?: string | null
          subtotal?: number
          total?: number
          vendedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ventas_carga_id_fkey"
            columns: ["carga_id"]
            isOneToOne: false
            referencedRelation: "cargas_camion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ventas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ventas_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ventas_pos_caja_id_fkey"
            columns: ["pos_caja_id"]
            isOneToOne: false
            referencedRelation: "pos_cajas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ventas_ruta_id_fkey"
            columns: ["ruta_id"]
            isOneToOne: false
            referencedRelation: "rutas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      abonar_credito_ruta: { Args: { p: Json }; Returns: undefined }
      abrir_carga_camion: { Args: { p: Json }; Returns: string }
      admin_editar_credito: {
        Args: {
          p_fecha: string
          p_fecha_limite: string
          p_id: string
          p_monto: number
          p_motivo: string
        }
        Returns: undefined
      }
      admin_eliminar_credito: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      anular_venta_camion: { Args: { p_venta: string }; Returns: undefined }
      cambios_desde: {
        Args: { p_desde: string }
        Returns: {
          cambios: number
          entidad: string
          ultimo: string
        }[]
      }
      cerrar_carga_camion: { Args: { p: Json }; Returns: string }
      cierre_global_ruta: { Args: { p: Json }; Returns: string }
      costo_producto_ruta: {
        Args: { p_producto: string; p_ruta: string }
        Returns: number
      }
      current_organization_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      editar_carga_camion: { Args: { p: Json }; Returns: string }
      editar_costo_carga: {
        Args: {
          p_carga: string
          p_costo: number
          p_motivo: string
          p_producto: string
        }
        Returns: undefined
      }
      eliminar_factura: {
        Args: { p_motivo: string; p_venta: string }
        Returns: undefined
      }
      es_equipo_carga: {
        Args: { p_carga: string; p_uid: string }
        Returns: boolean
      }
      finalizar_ruta_carga: {
        Args: { p_carga: string; p_nota: string }
        Returns: undefined
      }
      guardar_equipo_carga: {
        Args: { p_carga: string; p_usuarios: string[] }
        Returns: undefined
      }
      guardar_orden_productos: { Args: { p_items: Json }; Returns: number }
      guardar_orden_ruta: { Args: { p_items: Json }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_platform_admin: { Args: { _uid?: string }; Returns: boolean }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      liberar_sesion: { Args: { p_token: string }; Returns: undefined }
      pos_abrir_caja: { Args: { p: Json }; Returns: string }
      pos_cerrar_caja: { Args: { p: Json }; Returns: Json }
      pos_registrar_venta: { Args: { p: Json }; Returns: Json }
      reabrir_ruta_carga: {
        Args: { p_carga: string; p_motivo: string }
        Returns: undefined
      }
      reclamar_sesion: {
        Args: { p_tipo: string; p_token: string; p_user_agent?: string }
        Returns: undefined
      }
      registrar_devolucion: { Args: { p: Json }; Returns: string }
      registrar_merma_camion: { Args: { p: Json }; Returns: string }
      registrar_pago_venta: {
        Args: { p_medio: string; p_referencia: string; p_venta: string }
        Returns: undefined
      }
      sembrar_catalogo_opciones: { Args: { p_org: string }; Returns: undefined }
      sesion_vigente: {
        Args: { p_tipo: string; p_token: string }
        Returns: boolean
      }
      set_default_organization: { Args: { p_org: string }; Returns: undefined }
      telegram_recibir: {
        Args: {
          p_chat_id: number
          p_nombre: string
          p_texto: string
          p_token_hash?: string
          p_update_id: number
        }
        Returns: Json
      }
      vender_desde_camion: { Args: { p: Json }; Returns: Json }
    }
    Enums: {
      app_role: "administrador" | "vendedor" | "cobrador"
      estado_credito: "al_dia" | "vencido" | "cancelado"
      metodo_pago: "contado" | "credito"
      tipo_movimiento: "entrada" | "salida" | "ajuste"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["administrador", "vendedor", "cobrador"],
      estado_credito: ["al_dia", "vencido", "cancelado"],
      metodo_pago: ["contado", "credito"],
      tipo_movimiento: ["entrada", "salida", "ajuste"],
    },
  },
} as const
