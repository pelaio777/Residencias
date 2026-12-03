import React, { useState, useEffect, useRef } from 'react';
import * as XLSX from 'xlsx';
import Sidebar from '../Components/Sidebar';
import { useReactToPrint } from 'react-to-print';
import {
  ArrowLeftRight,
  Download,
  TrendingUp,
  FileText,
  AlertTriangle,
  CalendarDays,
  Gift
} from 'lucide-react';

import { BarChart, Bar, LineChart, Line, LabelList, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface ReportesProps {
  onLogout: () => void;
  onNavigate: (view: string) => void;
}

const Reportes: React.FC<ReportesProps> = ({ onLogout, onNavigate }) => {
  const [resumen, setResumen] = useState({
    total_aparatos: 0,
    total_prestados: 0,
    devoluciones_atrasadas: 0,
    en_mantenimiento: 0,
    total_donados: 0
  });
  const [topAparatos, setTopAparatos] = useState<any[]>([]);
  const [prestamosMes, setPrestamosMes] = useState<any[]>([]);
  const [actividades, setActividades] = useState<any[]>([]);
  const [donacionesStats, setDonacionesStats] = useState<{
    por_mes: { mes: string; total_donaciones: number }[];
    top_aparatos: { nombre: string; categoria: string; total_donados: number }[];
    recientes: {
      id_prestamo: number;
      fecha_donacion: string;
      aparato: string;
      categoria: string;
      beneficiario: string;
      telefono?: string;
      observaciones?: string;
    }[];
  }>({ por_mes: [], top_aparatos: [], recientes: [] });

  const [filtroTiempo, setFiltroTiempo] = useState('todos');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');




  const handleFiltroRapido = (valor: string) => {
    setFiltroTiempo(valor);
    const hoy = new Date();

    if (valor === 'todos') {
      setFechaInicio('');
      setFechaFin('');
    } else if (valor === 'este_mes') {
      const primerDia = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      setFechaInicio(primerDia.toISOString().split('T')[0]);
      setFechaFin(hoy.toISOString().split('T')[0]);
    } else if (valor === '3_meses') {
      const hace3 = new Date(hoy.getFullYear(), hoy.getMonth() - 3, hoy.getDate());
      setFechaInicio(hace3.toISOString().split('T')[0]);
      setFechaFin(hoy.toISOString().split('T')[0]);
    } else if (valor === 'este_anio') {
      const primerDiaAnio = new Date(hoy.getFullYear(), 0, 1);
      setFechaInicio(primerDiaAnio.toISOString().split('T')[0]);
      setFechaFin(hoy.toISOString().split('T')[0]);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const queryParams = new URLSearchParams();

        if (fechaInicio && fechaFin) {
          queryParams.append('fechaInicio', fechaInicio);
          queryParams.append('fechaFin', fechaFin);
        }

        const qs = queryParams.toString() ? `?${queryParams.toString()}` : '';

        const [resResumen, resTop, resMes, resActividades, resDonaciones] = await Promise.all([
          fetch(`http://localhost:3000/reportes/resumen${qs}`, { credentials: 'include' }),
          fetch(`http://localhost:3000/reportes/top-aparatos${qs}`, { credentials: 'include' }),
          fetch(`http://localhost:3000/reportes/prestamos-mes${qs}`, { credentials: 'include' }),
          fetch('http://localhost:3000/dashboard/actividad', { credentials: 'include' }),
          fetch(`http://localhost:3000/reportes/donaciones${qs}`, { credentials: 'include' })
        ]);

        if (resResumen.ok) setResumen(await resResumen.json());
        if (resTop.ok) setTopAparatos(await resTop.json());
        if (resMes.ok) setPrestamosMes(await resMes.json());
        if (resActividades.ok) setActividades(await resActividades.json());
        if (resDonaciones.ok) setDonacionesStats(await resDonaciones.json());
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, [fechaInicio, fechaFin]);

  const donados = resumen.total_donados || 0;
  const disponiblesCalculados = Math.max(0, resumen.total_aparatos - resumen.total_prestados - resumen.en_mantenimiento);

  const pieData = [
    { name: 'Disponibles', value: disponiblesCalculados, color: '#94d6c6' },
    { name: 'Prestados', value: resumen.total_prestados, color: '#ffe4c4' },
    { name: 'Donados', value: donados, color: '#c084fc' },
    { name: 'Mantenimiento', value: resumen.en_mantenimiento, color: '#ff8a71' }
  ];

  const handleExport = () => {
    const resumenGeneral = [
      { Métrica: 'Total Aparatos', Valor: resumen.total_aparatos },
      { Métrica: 'Total Prestados', Valor: resumen.total_prestados },
      { Métrica: 'Devoluciones Atrasadas', Valor: resumen.devoluciones_atrasadas },
      { Métrica: 'Aparatos Donados', Valor: donados },
      { Métrica: 'En Mantenimiento', Valor: resumen.en_mantenimiento },
    ];

    const actividadMensual = prestamosMes.map((item) => ({
      Mes: item.mes,
      Préstamos: item.total_prestamos,
    }));

    const masSolicitados = topAparatos.map((item) => ({
      Aparato: item.nombre,
      'Total Préstamos': item.total_prestamos,
    }));

    const donacionesMensuales = donacionesStats.por_mes.map((item) => ({
      Mes: item.mes,
      Donaciones: item.total_donaciones,
    }));

    const detalleDonaciones = donacionesStats.recientes.map((item) => ({
      Fecha: new Date(item.fecha_donacion).toLocaleDateString('es-MX'),
      Beneficiario: item.beneficiario,
      Teléfono: item.telefono || 'N/A',
      Aparato: item.aparato,
      Categoría: item.categoria,
      Observaciones: item.observaciones || 'Donación permanente',
    }));

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(resumenGeneral), 'Resumen');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(actividadMensual), 'Actividad Mensual');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(masSolicitados), 'Más Solicitados');
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(donacionesMensuales.length > 0 ? donacionesMensuales : [{ Mes: 'Sin datos', Donaciones: 0 }]),
      'Donaciones por Mes'
    );
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(detalleDonaciones.length > 0 ? detalleDonaciones : [{ Mensaje: 'Sin donaciones registradas en el periodo' }]),
      'Detalle Donaciones'
    );

    XLSX.writeFile(workbook, 'Reporte_Inventario.xlsx');
  };

  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: 'Reporte_Inventario_Palabras_de_Esperanza',
  });

  const disponibles = Math.max(
    0,
    resumen.total_aparatos - resumen.total_prestados - resumen.en_mantenimiento
  );

  const totalPrestamosPeriodo = prestamosMes.reduce(
    (acc, item) => acc + Number(item.total_prestamos || 0),
    0
  );

  const maxPrestamosMes = Math.max(
    1,
    ...prestamosMes.map((item) => Number(item.total_prestamos || 0))
  );

  const rangoReporte = (() => {
    if (fechaInicio && fechaFin) {
      return `${new Date(fechaInicio).toLocaleDateString('es-MX')} al ${new Date(fechaFin).toLocaleDateString('es-MX')}`;
    }

    if (filtroTiempo === 'este_mes') return 'Este mes';
    if (filtroTiempo === '3_meses') return 'Últimos 3 meses';
    if (filtroTiempo === 'este_anio') return 'Este año';

    return 'Todo el tiempo';
  })();

  const totalPatrimonio = resumen.total_aparatos + donados;

  const totalDonacionesPeriodo = donacionesStats.por_mes.reduce(
    (acc, item) => acc + Number(item.total_donaciones || 0),
    0
  );

  const maxDonacionesMes = Math.max(
    1,
    ...donacionesStats.por_mes.map((item) => Number(item.total_donaciones || 0))
  );

  const porcentajePrestado =
    resumen.total_aparatos > 0
      ? Math.round((resumen.total_prestados / resumen.total_aparatos) * 100)
      : 0;

  const porcentajeDonado =
    totalPatrimonio > 0
      ? Math.round((donados / totalPatrimonio) * 100)
      : 0;

  const hoyStr = new Date().toDateString();
  const actividadesHoy = actividades.filter(act => new Date(act.fecha).toDateString() === hoyStr);


  const handleExportarMorosidad = async () => {
    try {
      const response = await fetch('http://localhost:3000/reportes/morosidad', { credentials: 'include' });
      if (response.ok) {
        const data = await response.json();
        if (data.length === 0) {
          alert('No hay beneficiarios en mora en este momento.');
          return;
        }
        const morosidadExport = data.map((item: any) => ({
          'Beneficiario': item.beneficiario,
          'Teléfono': item.telefono,
          'Aparato': item.aparato,
          'Fecha Préstamo': new Date(item.fecha_prestamo).toLocaleDateString(),
          'Fecha Límite': new Date(item.fecha_limite_devolucion).toLocaleDateString(),
          'Días de Retraso': item.dias_retraso
        }));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(morosidadExport), 'Reporte de Morosidad');
        XLSX.writeFile(workbook, 'Reporte_Morosidad.xlsx');
      }
    } catch (error) {
      console.error('Error exportando morosidad:', error);
    }
  };

  return (
    <div className="flex h-screen bg-[#f3f4f6] font-sans relative overflow-hidden text-slate-900">
      <Sidebar
        activeView="reportes"
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <main className="flex-1 overflow-y-auto">


        <div className="p-10 space-y-6">

          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Reportes y Estadísticas</h2>
              <p className="text-slate-500 font-medium mt-1">
                Análisis de inventario, préstamos y actividad
              </p>
            </div>

            <div className="flex gap-3 print:hidden">
              <button
                onClick={handleExportarMorosidad}
                className="bg-rose-500 hover:bg-rose-600 text-white px-5 py-2.5 rounded-2xl font-black flex items-center gap-2 shadow-lg shadow-rose-500/30 transition-all active:scale-[0.98]"
              >
                <AlertTriangle size={18} />
                <span>Morosidad (CSV)</span>
              </button>

              <button
                onClick={handlePrint}
                className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 py-2.5 rounded-2xl font-black flex items-center gap-2 shadow-lg shadow-emerald-500/30 transition-all active:scale-[0.98]"
              >
                <FileText size={18} />
                <span>Exportar PDF</span>
              </button>

              <button
                onClick={handleExport}
                className="bg-[#5ba4c7] hover:bg-[#4a8ba9] text-white px-5 py-2.5 rounded-2xl font-black flex items-center gap-2 shadow-lg shadow-[#5ba4c7]/30 transition-all active:scale-[0.98]"
              >
                <Download size={18} />
                <span>Exportar Excel</span>
              </button>
            </div>
          </div>

          {/* Filtros de Fecha */}
          <div className="flex flex-col xl:flex-row items-center gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-2">
              <CalendarDays size={18} className="text-[#5ba4c7]" />
              <span className="text-sm font-bold text-slate-700">Rango de fechas:</span>
            </div>
            <select
              className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-[#5ba4c7] focus:border-[#5ba4c7] block p-2.5 font-semibold outline-none cursor-pointer min-w-[180px] shadow-sm"
              value={filtroTiempo}
              onChange={(e) => handleFiltroRapido(e.target.value)}
            >
              <option value="todos">Todo el tiempo</option>
              <option value="este_mes">Este mes</option>
              <option value="3_meses">Últimos 3 meses</option>
              <option value="este_anio">Este año</option>
              <option value="personalizado">Personalizado...</option>
            </select>

            {filtroTiempo === 'personalizado' && (
              <div className="flex items-center gap-3 animate-in fade-in slide-in-from-left-2">
                <input type="date" className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg p-2.5 font-semibold outline-none focus:border-[#5ba4c7] shadow-sm" value={fechaInicio} onChange={e => setFechaInicio(e.target.value)} />
                <span className="text-slate-400 font-bold uppercase text-xs">A</span>
                <input type="date" className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg p-2.5 font-semibold outline-none focus:border-[#5ba4c7] shadow-sm" value={fechaFin} onChange={e => setFechaFin(e.target.value)} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            <MetricCard
              icon={<TrendingUp size={24} />}
              iconColor="bg-white/20"
              bgColor="bg-[#94d6c6]"
              value={resumen.total_aparatos.toString()}
              title="Total Aparatos"
              subtitle="En inventario global"
            />
            <MetricCard
              icon={<ArrowLeftRight size={24} />}
              iconColor="bg-white/20"
              bgColor="bg-[#ffe4c4]"
              value={resumen.total_prestados.toString()}
              title="Préstamos Activos"
              subtitle="Inventario ocupado"
            />
            <MetricCard
              icon={<AlertTriangle size={24} />}
              iconColor="bg-white/20"
              bgColor="bg-[#ffcc6f]"
              value={resumen.devoluciones_atrasadas.toString()}
              title="Préstamos Vencidos"
              subtitle="Requieren atención"
            />
            <MetricCard
              icon={<Gift size={24} />}
              iconColor="bg-white/20"
              bgColor="bg-purple-200 text-purple-950"
              value={(resumen.total_donados || 0).toString()}
              title="Aparatos Donados"
              subtitle="Donaciones permanentes"
            />
            <MetricCard
              icon={<FileText size={24} />}
              iconColor="bg-white/20"
              bgColor="bg-[#ff8a71]"
              value={resumen.en_mantenimiento.toString()}
              title="Mantenimiento"
              subtitle="Reparación o baja"
            />
          </div>

          {/* Actividad Detallada de Hoy */}
          <section className="bg-white rounded-[40px] border border-slate-100 shadow-sm p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black text-slate-900">Actividad Detallada de Hoy</h3>
                <p className="text-xs text-slate-500 font-bold mt-1">Desglose de préstamos, devoluciones y donaciones procesados durante el día</p>
              </div>
              <div className="px-4 py-2 bg-[#ffe4c4] text-[#8a5b29] text-xs font-black uppercase tracking-widest rounded-full shadow-sm">
                {actividadesHoy.length} Movimientos
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50">
                  <tr className="border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Hora</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Usuario</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Tipo</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Aparato</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {actividadesHoy.length > 0 ? (
                    actividadesHoy.map((act, index) => (
                      <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-slate-500 font-bold">
                          {new Date(act.fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-6 py-4 font-black text-slate-900">{act.usuario}</td>
                        <td className="px-6 py-4">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${act.tipo === 'prestamo'
                              ? 'bg-blue-100 text-blue-800 border-blue-200'
                              : act.tipo === 'donacion'
                                ? 'bg-purple-100 text-purple-800 border-purple-200'
                                : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            }`}>
                            {act.tipo === 'prestamo' ? 'Préstamo' : act.tipo === 'donacion' ? 'Donación' : 'Devolución'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-600 font-medium">{act.aparato}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-400 font-medium">
                        No se han registrado transacciones el día de hoy.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <section className="bg-white rounded-[40px] border border-slate-100 shadow-sm p-8">
              <h3 className="text-xl font-black text-slate-900 mb-6">Tendencia de Préstamos (Últimos meses)</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={prestamosMes}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                    <RechartsTooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    <Bar dataKey="total_prestamos" name="Préstamos" fill="#5ba4c7" radius={[4, 4, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-white rounded-[40px] border border-slate-100 shadow-sm p-8">
              <h3 className="text-xl font-black text-slate-900 mb-6">Estado Global del Inventario</h3>
              <div className="flex flex-col md:flex-row items-center justify-center gap-12 py-4 h-64">
                <div className="w-48 h-48 relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-4">
                  {pieData.map((item) => (
                    <div key={item.name} className="flex items-center gap-3 text-sm font-black uppercase tracking-wider">
                      <span
                        className="w-3 h-3 rounded-full shadow-sm"
                        style={{ backgroundColor: item.color }}
                      ></span>
                      <span className="text-slate-700">
                        {item.name}: <span translate="no" style={{ color: item.color === '#ffe4c4' ? '#d97706' : item.color }}>{item.value}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <section className="bg-white rounded-[40px] border border-slate-100 shadow-sm p-8">
              <h3 className="text-xl font-black text-slate-900 mb-8">Top 5 Aparatos Más Solicitados</h3>
              <div className="space-y-6">
                {topAparatos.map((item, index) => {
                  const maxPrestamos = Math.max(...topAparatos.map(t => t.total_prestamos));
                  const percent = maxPrestamos > 0 ? (item.total_prestamos / maxPrestamos) * 100 : 0;
                  return (
                    <div key={item.nombre} className="grid grid-cols-[30px_1fr_50px] items-center gap-6">
                      <div className="w-8 h-8 rounded-full bg-[#5ba4c7]/10 text-[#5ba4c7] font-black text-sm flex items-center justify-center">
                        {index + 1}
                      </div>
                      <div>
                        <span className="text-sm text-slate-700 font-bold block mb-1">{item.nombre}</span>
                        <div className="w-full h-2 bg-slate-50 rounded-2xl overflow-hidden border border-slate-100">
                          <div
                            className="h-full bg-[#94d6c6] rounded-xl shadow-sm transition-all duration-1000"
                            style={{ width: `${percent}%` }}
                          ></div>
                        </div>
                      </div>
                      <span className="text-sm text-slate-900 font-black" translate="no">{item.total_prestamos}</span>
                    </div>
                  );
                })}
                {topAparatos.length === 0 && (
                  <p className="text-slate-400 text-sm font-bold text-center py-4">No hay datos suficientes</p>
                )}
              </div>
            </section>

                {/* Estadísticas de Donaciones (solo gráfico de nodos) */}
                <section className="bg-white rounded-[40px] border border-slate-100 shadow-sm p-8 flex flex-col justify-between space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                          <Gift size={22} />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-slate-900">Estadísticas de Donaciones</h3>
                          <p className="text-xs text-slate-500 font-bold mt-0.5">
                            Tendencia mensual de aparatos donados permanentemente
                          </p>
                        </div>
                      </div>

                      <div className="px-4 py-2 bg-purple-50 text-purple-800 border border-purple-100 text-xs font-black rounded-full self-start sm:self-auto">
                        Total donados: <span translate="no">{donados}</span> (<span translate="no">{porcentajeDonado}%</span>)
                      </div>
                    </div>

                      <div className="bg-slate-50/70 rounded-3xl border border-slate-100 p-5 flex-1">
                        <h4 className="text-sm font-black text-slate-800 mb-3">Donaciones por Mes</h4>
                        <div className="h-60 w-full">
                          {donacionesStats.por_mes.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={donacionesStats.por_mes} margin={{ top: 24, right: 24, left: 0, bottom: 8 }}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                              <XAxis dataKey="mes" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} dy={8} />
                              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} domain={[0, (dataMax: number) => Math.max(dataMax + 1, 4)]} />
                              <RechartsTooltip
                                cursor={{ stroke: '#d8b4fe', strokeWidth: 2, strokeDasharray: '4 4' }}
                                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                              />
                              <Line
                                type="monotone"
                                dataKey="total_donaciones"
                                name="Donaciones"
                                stroke="#a855f7"
                                strokeWidth={3}
                                dot={{ r: 8, fill: '#a855f7', stroke: '#ffffff', strokeWidth: 3 }}
                                activeDot={{ r: 10, fill: '#7e22ce', stroke: '#f3e8ff', strokeWidth: 4 }}
                              >
                                <LabelList dataKey="total_donaciones" position="top" offset={12} style={{ fontSize: 12, fontWeight: 900, fill: '#7e22ce' }} />
                              </Line>
                            </LineChart>
                    </ResponsiveContainer>
                        ) : (
                        <div className="h-full flex items-center justify-center text-xs font-bold text-slate-400">
                          Sin actividad de donaciones en este periodo
                        </div>
                  )}
                      </div>
                    </div>
            </section>
          </div>
        </div>
      </main>

      {/* Plantilla profesional para PDF */}
      <div className="fixed -left-[9999px] top-0 bg-white">
        <style>{`
    @media print {
      body {
        background-color: #ffffff !important;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    }
  `}</style>
        <div
          ref={printRef}
          className="w-[794px] min-h-[1123px] bg-white text-slate-900 font-sans p-10"
          style={{ backgroundColor: '#ffffff' }}
        >
          {/* Encabezado */}
          <div className="flex items-start justify-between border-b-4 border-[#5ba4c7] pb-6 mb-8">
            <div className="flex items-center gap-5">
              <div className="w-28 h-24 border border-slate-200 rounded-2xl flex items-center justify-center p-3">
                <img
                  src="/src/assets/logo.png"
                  alt="Logo Palabras de Esperanza"
                  className="max-w-full max-h-full object-contain"
                />
              </div>

              <div>
                <h1 className="text-2xl font-black text-slate-900 leading-tight">
                  Reporte Estadístico de Inventario
                </h1>
                <p className="text-sm font-bold text-[#5ba4c7] mt-1">
                  Centro Comunitario Palabras de Esperanza
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  Análisis de inventario, préstamos, donaciones, morosidad y mantenimiento.
                </p>
              </div>
            </div>

            <div className="text-right text-xs text-slate-500">
              <p className="font-black text-slate-800">Fecha de generación</p>
              <p translate="no">{new Date().toLocaleDateString('es-MX')}</p>
              <p className="font-black text-slate-800 mt-3">Periodo</p>
              <p>{rangoReporte}</p>
            </div>
          </div>

          {/* Resumen ejecutivo */}
          <section className="mb-8">
            <h2 className="text-lg font-black text-slate-900 mb-3">
              Resumen ejecutivo
            </h2>

            <div className="bg-[#f1fbfe] border border-[#9bd8ea] rounded-2xl p-5">
              <p className="text-sm leading-7 text-slate-700">
                Durante el periodo analizado se registran{' '}
                <span className="font-black text-slate-900" translate="no">{resumen.total_aparatos}</span>{' '}
                <span className="font-black text-slate-900">aparatos</span> en inventario activo, de los cuales{' '}
                <span className="font-black text-slate-900" translate="no">{resumen.total_prestados}</span> se
                encuentran actualmente prestados. Además, se registran{' '}
                <span className="font-black text-slate-900" translate="no">{donados}</span>{' '}
                <span className="font-black text-slate-900">aparatos donados</span> de forma permanente,{' '}
                <span className="font-black text-slate-900" translate="no">{resumen.devoluciones_atrasadas}</span>{' '}
                <span className="font-black text-slate-900">préstamos vencidos</span> y{' '}
                <span className="font-black text-slate-900" translate="no">{resumen.en_mantenimiento}</span>{' '}
                <span className="font-black text-slate-900">aparatos</span> en mantenimiento o reparación.
              </p>
            </div>
          </section>

          {/* Indicadores principales */}
          <section className="mb-8">
            <h2 className="text-lg font-black text-slate-900 mb-4">
              Indicadores principales
            </h2>

            <div className="grid grid-cols-5 gap-3">
              <div className="rounded-2xl bg-[#94d6c6] p-4">
                <p className="text-3xl font-black text-slate-900" translate="no">
                  {resumen.total_aparatos}
                </p>
                <p className="text-xs font-black uppercase text-slate-800 mt-2">
                  Total aparatos
                </p>
                <p className="text-[10px] font-bold text-slate-700 mt-1">
                  Inventario global
                </p>
              </div>

              <div className="rounded-2xl bg-[#ffe4c4] p-4">
                <p className="text-3xl font-black text-slate-900" translate="no">
                  {resumen.total_prestados}
                </p>
                <p className="text-xs font-black uppercase text-slate-800 mt-2">
                  Prestados
                </p>
                <p className="text-[10px] font-bold text-slate-700 mt-1">
                  <span translate="no">{porcentajePrestado}%</span> del inventario
                </p>
              </div>

              <div className="rounded-2xl bg-[#ffcc6f] p-4">
                <p className="text-3xl font-black text-slate-900" translate="no">
                  {resumen.devoluciones_atrasadas}
                </p>
                <p className="text-xs font-black uppercase text-slate-800 mt-2">
                  Vencidos
                </p>
                <p className="text-[10px] font-bold text-slate-700 mt-1">
                  Requieren seguimiento
                </p>
              </div>

              <div className="rounded-2xl bg-[#e9d5ff] p-4">
                <p className="text-3xl font-black text-slate-900" translate="no">
                  {donados}
                </p>
                <p className="text-xs font-black uppercase text-slate-800 mt-2">
                  Donados
                </p>
                <p className="text-[10px] font-bold text-slate-700 mt-1">
                  Donaciones permanentes
                </p>
              </div>

              <div className="rounded-2xl bg-[#ff8a71] p-4">
                <p className="text-3xl font-black text-slate-900" translate="no">
                  {resumen.en_mantenimiento}
                </p>
                <p className="text-xs font-black uppercase text-slate-800 mt-2">
                  Mantenimiento
                </p>
                <p className="text-[10px] font-bold text-slate-700 mt-1">
                  Reparación o baja
                </p>
              </div>
            </div>
          </section>

          {/* Estado del inventario */}
          <section className="mb-8">
            <h2 className="text-lg font-black text-slate-900 mb-4">
              Estado general del inventario
            </h2>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 font-black text-slate-700">
                      Estado
                    </th>
                    <th className="text-center px-4 py-3 font-black text-slate-700">
                      Cantidad
                    </th>
                    <th className="text-left px-4 py-3 font-black text-slate-700">
                      Representación
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {[
                    { label: 'Disponibles', value: disponibles, color: '#94d6c6' },
                    { label: 'Prestados', value: resumen.total_prestados, color: '#ffe4c4' },
                    { label: 'Donados', value: donados, color: '#c084fc' },
                    { label: 'Mantenimiento', value: resumen.en_mantenimiento, color: '#ff8a71' }
                  ].map((item) => {
                    const percent =
                      totalPatrimonio > 0
                        ? Math.round((item.value / totalPatrimonio) * 100)
                        : 0;

                    return (
                      <tr key={item.label} className="border-t border-slate-100">
                        <td className="px-4 py-3 font-bold text-slate-700">
                          {item.label}
                        </td>
                        <td className="px-4 py-3 text-center font-black text-slate-900" translate="no">
                          {item.value}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${percent}%`,
                                  backgroundColor: item.color
                                }}
                              ></div>
                            </div>
                            <span className="text-xs font-black text-slate-500 w-10" translate="no">
                              {percent}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Actividad mensual */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black text-slate-900">
                Actividad mensual de préstamos
              </h2>
              <p className="text-xs font-bold text-slate-500">
                Total del periodo: <span translate="no">{totalPrestamosPeriodo}</span> préstamos
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 font-black text-slate-700">
                      Mes
                    </th>
                    <th className="text-center px-4 py-3 font-black text-slate-700">
                      Préstamos
                    </th>
                    <th className="text-left px-4 py-3 font-black text-slate-700">
                      Comparativo
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {prestamosMes.length > 0 ? (
                    prestamosMes.map((item, index) => {
                      const total = Number(item.total_prestamos || 0);
                      const percent = Math.round((total / maxPrestamosMes) * 100);

                      return (
                        <tr key={index} className="border-t border-slate-100">
                          <td className="px-4 py-3 font-bold text-slate-700">
                            {item.mes}
                          </td>
                          <td className="px-4 py-3 text-center font-black text-slate-900">
                            {total}
                          </td>
                          <td className="px-4 py-3">
                            <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#5ba4c7] rounded-full"
                                style={{ width: `${percent}%` }}
                              ></div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-6 text-center text-slate-500 font-bold"
                      >
                        No hay actividad mensual registrada.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Top aparatos */}
          <section className="mb-8" style={{ pageBreakBefore: 'always', breakBefore: 'page', paddingTop: '48px' }}>
            <h2 className="text-lg font-black text-slate-900 mb-4">
              Top 5 aparatos más solicitados
            </h2>

            <div className="border border-slate-200 rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="text-center px-4 py-3 font-black text-slate-700 w-16">
                      #
                    </th>
                    <th className="text-left px-4 py-3 font-black text-slate-700">
                      Aparato
                    </th>
                    <th className="text-center px-4 py-3 font-black text-slate-700">
                      Total préstamos
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {topAparatos.length > 0 ? (
                    topAparatos.slice(0, 5).map((item, index) => (
                      <tr key={item.nombre} className="border-t border-slate-100">
                        <td className="px-4 py-3 text-center font-black text-[#5ba4c7]" translate="no">
                          {index + 1}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-700">
                          {item.nombre}
                        </td>
                        <td className="px-4 py-3 text-center font-black text-slate-900" translate="no">
                          {item.total_prestamos}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-6 text-center text-slate-500 font-bold"
                      >
                        No hay datos suficientes.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Estadísticas de donaciones */}
          <section className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black text-slate-900">
                Estadísticas de donaciones
              </h2>
              <p className="text-xs font-bold text-purple-700">
                Total del periodo: <span translate="no">{totalDonacionesPeriodo || donados}</span> donaciones
              </p>
            </div>

                      <div className="border border-slate-200 rounded-2xl overflow-hidden">
                        <table className="w-full text-sm">
                          <thead className="bg-purple-50">
                            <tr>
                              <th className="text-left px-4 py-3 font-black text-slate-700">Mes</th>
                              <th className="text-center px-4 py-3 font-black text-slate-700">Donaciones</th>
                              <th className="text-left px-4 py-3 font-black text-slate-700">Comparativo</th>
                            </tr>
                          </thead>
                          <tbody>
                            {donacionesStats.por_mes.length > 0 ? (
                              donacionesStats.por_mes.map((item, index) => {
                                const total = Number(item.total_donaciones || 0);
                                const percent = Math.round((total / maxDonacionesMes) * 100);
                                return (
                                  <tr key={index} className="border-t border-slate-100">
                                    <td className="px-4 py-3 font-bold text-slate-700" translate="no">{item.mes}</td>
                                    <td className="px-4 py-3 text-center font-black text-slate-900" translate="no">{total}</td>
                                    <td className="px-4 py-3">
                                      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-[#a855f7] rounded-full" style={{ width: `${percent}%` }}></div>
                                      </div>
                                    </td>
                                  </tr>
                                );
              })
                          ) : (
                          <tr>
                              <td colSpan={3} className="px-4 py-6 text-center text-slate-500 font-bold">
                                No se registraron donaciones en este periodo.
                              </td>
                          </tr>
            )}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  {/* Observaciones */}
                  <section className="mb-10">
                    <h2 className="text-lg font-black text-slate-900 mb-4">
                      Observaciones operativas
                    </h2>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="border border-slate-200 rounded-2xl p-4">
                        <p className="text-sm font-black text-slate-900">
                          Seguimiento de préstamos
                        </p>
                        <p className="text-xs text-slate-600 leading-6 mt-2">
                          Se recomienda revisar los préstamos vencidos y contactar a los
                          beneficiarios correspondientes para mantener actualizado el flujo de
                          devolución.
                        </p>
                      </div>

                      <div className="border border-slate-200 rounded-2xl p-4">
                        <p className="text-sm font-black text-slate-900">
                          Control de disponibilidad
                        </p>
                        <p className="text-xs text-slate-600 leading-6 mt-2">
                          El inventario disponible debe revisarse periódicamente para detectar
                          necesidades de mantenimiento, reposición o adquisición de nuevos
                          aparatos.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Pie de página */}
                  <div className="border-t border-slate-200 pt-4 flex items-center justify-between text-[10px] text-slate-400">
                    <p>
                      Reporte generado automáticamente por el Sistema de Control de Inventarios.
                    </p>
                    <p>
                      Palabras de Esperanza · {new Date().getFullYear()}
                    </p>
                  </div>
              </div>
</div>

      </div>
      );
};



      const MetricCard = ({
        icon,
        iconColor,
        value,
        title,
        subtitle,
        bgColor,
}: {
        icon: React.ReactNode;
      iconColor: string;
      value: string;
      title: string;
      subtitle: string;
      bgColor: string;
}) => (
      <div className={`${bgColor} p-8 rounded-[40px] shadow-sm space-y-4 group hover:shadow-md transition-all`}>
        <div className={`${iconColor} w-14 h-14 rounded-2xl flex items-center justify-center text-slate-900/80 shadow-sm group-hover:scale-110 transition-transform backdrop-blur-md`}>
          {icon}
        </div>
        <div>
          <h4 className="text-4xl font-black text-slate-900 tracking-tighter leading-none">{value}</h4>
          <p className="mt-2 text-sm font-bold text-slate-900/60">{title}</p>
          <p className="mt-2 text-[10px] font-black uppercase tracking-widest text-slate-900/40">{subtitle}</p>
        </div>
      </div>
      );

      export default Reportes;