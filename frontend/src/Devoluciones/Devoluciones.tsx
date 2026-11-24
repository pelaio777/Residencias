import React, { useState, useRef } from 'react';
import Sidebar from '../Components/Sidebar';
import {
  RotateCcw,
  Search,
  Calendar,
  Package2,
  User,
  Hash,
  AlertCircle,
  Camera,
  Upload,
  X,
  Download,
  Printer,
  FileText,
  History,
  Gift
} from 'lucide-react';
interface DevolucionesProps {
  onLogout: () => void;
  onNavigate: (view: string) => void;
}

const Devoluciones: React.FC<DevolucionesProps> = ({ onLogout, onNavigate }) => {
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [fechaDevolucion, setFechaDevolucion] = useState(new Date().toISOString().split('T')[0]);
  const [estadoAparato, setEstadoAparato] = useState('Bueno - Uso normal');
  const [requiereMantenimiento, setRequiereMantenimiento] = useState(false);
  const [observaciones, setObservaciones] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [multaOCargo, setMultaOCargo] = useState('0');
  const [busquedaHistorial, setBusquedaHistorial] = useState('');
  const [ticketModal, setTicketModal] = useState<any>(null);

  const [fotografiasDanios, setFotografiasDanios] = useState<File[]>([]);
  const [previewFotos, setPreviewFotos] = useState<string[]>([]);

  const inputFotosRef = useRef<HTMLInputElement | null>(null);

  const [activeLoans, setActiveLoans] = useState<any[]>([]);
  const [historialDevoluciones, setHistorialDevoluciones] = useState<any[]>([]);
  const [isHistorialModalOpen, setIsHistorialModalOpen] = useState(false);



  const fetchPrestamos = async () => {
    try {
      const response = await fetch('http://localhost:3000/prestamos', { credentials: 'include' });
      const data = await response.json();
      const activos = data.filter((p: any) => p.estado_prestamo === 'Activo');
      setActiveLoans(activos.map((p: any) => ({
        id: p.id_prestamo.toString(),
        beneficiario: p.nombre_beneficiario,
        aparato: p.nombre_articulo,
        fechaPrestamo: p.fecha_prestamo,
        fechaEsperada: p.fecha_limite_devolucion,
        cantidad: 1
      })));
    } catch (error) {
      console.error('Error fetching prestamos:', error);
    }
  };

  const fetchDevoluciones = async () => {
    try {
      const response = await fetch('http://localhost:3000/devoluciones', { credentials: 'include' });
      const data = await response.json();
      setHistorialDevoluciones(data);
    } catch (error) {
      console.error('Error fetching devoluciones:', error);
    }
  };

React.useEffect(() => {
  fetchPrestamos();
  fetchDevoluciones();
}, []);

  const historialFiltrado = historialDevoluciones.filter(dev => {
    const texto = busquedaHistorial.toLowerCase();
    const fechaStr = new Date(dev.fecha_devolucion).toLocaleDateString('es-MX');
    return (
      (dev.nombre_beneficiario?.toLowerCase() || '').includes(texto) ||
      (dev.nombre_articulo?.toLowerCase() || '').includes(texto) ||
      fechaStr.includes(texto)
    );
  });

  const handleExportCSV = () => {
    const encabezados = ['ID Registro', 'Tipo', 'ID Préstamo', 'Beneficiario', 'Artículo', 'Fecha', 'Estado Físico', 'Multa o Cargo', 'Observaciones'];
    const filas = historialFiltrado.map(dev => {
      const esDonacion = dev.estado_fisico_recibido === 'Donado' || dev.estado_prestamo === 'Donado' || (dev.observaciones_devolucion || '').includes('[DONACIÓN]');
      return [
        dev.id_devolucion,
        esDonacion ? 'Donación' : 'Devolución',
        dev.id_prestamo,
        `"${dev.nombre_beneficiario}"`,
        `"${dev.nombre_articulo}"`,
        new Date(dev.fecha_devolucion).toLocaleDateString('es-MX'),
        dev.estado_fisico_recibido,
        dev.multa_o_cargo,
        `"${dev.observaciones_devolucion || ''}"`
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + encabezados.join(",") + "\n" 
      + filas.map(e => e.join(",")).join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `historial_movimientos_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const prestamosFiltrados = activeLoans.filter((loan) => {
    const texto = busqueda.toLowerCase();
    return (
      loan.id.toLowerCase().includes(texto) ||
      loan.beneficiario.toLowerCase().includes(texto) ||
      loan.aparato.toLowerCase().includes(texto)
    );
  });

  const selectedLoan = activeLoans.find((loan) => loan.id === selectedLoanId);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const hayDanios =
    estadoAparato.includes('Malo') ||
    estadoAparato.includes('Inutilizable') ||
    requiereMantenimiento;

  const limpiarPreviews = () => {
    previewFotos.forEach((url) => URL.revokeObjectURL(url));
  };

  const handleFotosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const archivos = Array.from(files);
    const imagenesValidas = archivos.filter((file) => file.type.startsWith('image/'));

    if (imagenesValidas.length === 0) {
      alert('Solo puedes seleccionar imágenes.');
      return;
    }

    limpiarPreviews();

    setFotografiasDanios(imagenesValidas);
    setPreviewFotos(imagenesValidas.map((file) => URL.createObjectURL(file)));
  };

  const eliminarFoto = (index: number) => {
    const nuevasFotos = [...fotografiasDanios];
    const nuevasPreviews = [...previewFotos];

    URL.revokeObjectURL(nuevasPreviews[index]);

    nuevasFotos.splice(index, 1);
    nuevasPreviews.splice(index, 1);

    setFotografiasDanios(nuevasFotos);
    setPreviewFotos(nuevasPreviews);
  };

  const handleRegistrarDevolucion = async () => {
    if (!selectedLoanId || !selectedLoan) {
      alert('Selecciona un préstamo.');
      return;
    }

    if (hayDanios && fotografiasDanios.length === 0) {
      alert('Debes agregar al menos una fotografía cuando el aparato tenga daños o requiera mantenimiento.');
      return;
    }

    const estadoFisicoDB = estadoAparato.split(' - ')[0];

    if (estadoFisicoDB === 'Dañado' || estadoFisicoDB === 'Inutilizable') {
      const valorMulta = parseFloat(multaOCargo) || 0;
      if (valorMulta === 0 && observaciones.trim() === '') {
        alert('Si el aparato se devuelve con daños, debes registrar una multa/cargo o proporcionar una justificación en observaciones.');
        return;
      }
    }

    const datosDevolucion = {
      id_prestamo: parseInt(selectedLoanId, 10),
      id_usuario_recibe: 1,
      estado_fisico_recibido: estadoFisicoDB,
      multa_o_cargo: parseFloat(multaOCargo) || 0,
      observaciones: observaciones + (requiereMantenimiento ? ' [Requiere mantenimiento]' : ''),
      es_donacion: false
    };

    try {
      const response = await fetch('http://localhost:3000/devoluciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(datosDevolucion)
      });
      
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Error al registrar la devolución');
      }

      alert('Devolución registrada correctamente.');
      
      const ticketInfo = {
        id_devolucion: result.devolucion?.id_devolucion || 'N/A',
        beneficiario: selectedLoan.beneficiario,
        aparato: selectedLoan.aparato,
        fecha: new Date().toLocaleDateString('es-MX'),
        estadoFisico: estadoFisicoDB,
        multaOCargo: parseFloat(multaOCargo) || 0,
        tipoOperacion: 'Devolución',
        observaciones: observaciones + (requiereMantenimiento ? ' [Requiere mantenimiento]' : '')
      };

      setTicketModal(ticketInfo);
      
      setSelectedLoanId(null);
      setEstadoAparato('Bueno - Uso normal');
      setRequiereMantenimiento(false);
      setObservaciones('');
      setMultaOCargo('0');
      limpiarPreviews();
      setFotografiasDanios([]);
      setPreviewFotos([]);
      
      fetchPrestamos();
      fetchDevoluciones();
    } catch (error: any) {
      console.error(error);
      alert(error.message);
    }
  };

  const handleRegistrarDonacion = async () => {
    if (!selectedLoanId || !selectedLoan) {
      alert('Selecciona un préstamo.');
      return;
    }

    const confirmar = window.confirm(
      `¿Deseas registrar este aparato (${selectedLoan.aparato}) como DONACIÓN DEFINITIVA para el beneficiario ${selectedLoan.beneficiario}?\n\n` +
      `Al confirmar, el aparato pasará a ser donado de forma permanente a la persona y se descontará del inventario total de la fundación.`
    );
    if (!confirmar) return;

    const datosDonacion = {
      id_prestamo: parseInt(selectedLoanId, 10),
      id_usuario_recibe: 1,
      estado_fisico_recibido: 'Donado',
      multa_o_cargo: 0,
      observaciones: observaciones ? `[DONACIÓN] ${observaciones}` : '[DONACIÓN] Aparato donado permanentemente al beneficiario.',
      es_donacion: true
    };

    try {
      const response = await fetch('http://localhost:3000/devoluciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(datosDonacion)
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Error al registrar la donación');
      }

      alert('Donación registrada exitosamente.');

      const ticketInfo = {
        id_devolucion: result.devolucion?.id_devolucion || 'N/A',
        beneficiario: selectedLoan.beneficiario,
        aparato: selectedLoan.aparato,
        fecha: new Date().toLocaleDateString('es-MX'),
        estadoFisico: 'Donado',
        multaOCargo: 0,
        tipoOperacion: 'Donación Permanente',
        observaciones: observaciones || 'Donación permanente realizada por la fundación.'
      };

      setTicketModal(ticketInfo);

      setSelectedLoanId(null);
      setEstadoAparato('Bueno - Uso normal');
      setRequiereMantenimiento(false);
      setObservaciones('');
      setMultaOCargo('0');
      limpiarPreviews();
      setFotografiasDanios([]);
      setPreviewFotos([]);

      fetchPrestamos();
      fetchDevoluciones();
    } catch (error: any) {
      console.error(error);
      alert(error.message);
    }
  };

  return (
    <div className="flex h-screen bg-[#f3f4f6] font-sans relative overflow-hidden text-slate-900">
     <Sidebar
  activeView="devoluciones"
  onNavigate={onNavigate}
  onLogout={onLogout}
/>

      <main className="flex-1 overflow-y-auto">
        

        <div className="p-10 space-y-8">
          <div className="flex items-center justify-between">
  <div>
    <h2 className="text-2xl font-extrabold text-slate-900">
      Devoluciones de Aparatos
    </h2>
    <p className="text-slate-500 font-medium mt-1">
      Registrar devolución de aparatos prestados
    </p>
  </div>

  <button
    onClick={() => setIsHistorialModalOpen(true)}
    className="flex items-center gap-2 bg-white hover:bg-slate-50 text-[#5ba4c7] px-5 py-3 rounded-2xl font-black text-sm border border-[#5ba4c7]/20 shadow-sm transition-all active:scale-[0.98]"
  >
    <History size={20} />
    <span>Historial de Devoluciones</span>

    <span className="ml-1 px-2 py-0.5 rounded-full bg-[#5ba4c7]/10 text-[#5ba4c7] text-[10px] font-black">
      {historialDevoluciones.length}
    </span>
  </button>
</div>

          <div className="grid grid-cols-3 gap-8 items-start">
            <div className="col-span-1 bg-sky-50/50 p-6 rounded-[40px] border border-sky-100/50 shadow-sm space-y-6">
              <h3 className="text-xl font-black text-slate-900 px-2 tracking-tight">Préstamos Activos</h3>

              <div className="relative">
                <Search
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
                  size={18}
                />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar préstamo..."
                  className="w-full pl-12 pr-5 py-3.5 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7]/50 transition-all text-sm font-medium"
                />
              </div>

              <div className="space-y-4 h-[60vh] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 pr-2">
                {prestamosFiltrados.map((loan, index) => {
                  const colors = [
                    { bg: 'bg-[#94d6c6]', shadow: 'shadow-[#94d6c6]/20' },
                    { bg: 'bg-[#ffe4c4]', shadow: 'shadow-[#ffe4c4]/20' },
                    { bg: 'bg-[#ff8a71]', shadow: 'shadow-[#ff8a71]/20' },
                    { bg: 'bg-[#ffcc6f]', shadow: 'shadow-[#ffcc6f]/20' }
                  ];
                  const color = colors[index % colors.length];
                  const isSelected = selectedLoanId === loan.id;

                  return (
                    <button
                      key={loan.id}
                      onClick={() => setSelectedLoanId(loan.id)}
                      className={`w-full text-left p-6 rounded-[32px] border transition-all shadow-lg ${color.bg} ${color.shadow} ${
                        isSelected
                          ? 'ring-4 ring-slate-900/10 border-slate-900/20 scale-[1.02]'
                          : 'border-transparent hover:scale-[1.01] hover:shadow-xl'
                      }`}
                    >
                      <p className="font-black text-lg text-slate-900 mb-1">{loan.id}</p>
                      <p className="text-sm text-slate-900/80 font-bold mb-2">{loan.beneficiario}</p>
                      <div className="flex items-center gap-2">
                        <span className="px-3 py-1 bg-white/30 rounded-full text-[10px] font-black uppercase tracking-wider text-slate-900/60 backdrop-blur-sm">
                          {loan.aparato}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedLoan ? (
              <div className="col-span-2 bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm space-y-8">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-6">
                    Información del Préstamo
                  </h3>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <div className="flex items-start gap-3">
                        <Hash className="w-5 h-5 text-[#5ba4c7] mt-0.5" />
                        <div>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                            ID Préstamo
                          </p>
                          <p className="text-base font-bold text-slate-800">{selectedLoan.id}</p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Package2 className="w-5 h-5 text-[#5ba4c7] mt-0.5" />
                        <div>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                            Aparato
                          </p>
                          <p className="text-base font-bold text-slate-800">
                            {selectedLoan.aparato}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Calendar className="w-5 h-5 text-[#5ba4c7] mt-0.5" />
                        <div>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                            Fecha de préstamo
                          </p>
                          <p className="text-base font-bold text-slate-800">
                            {formatDate(selectedLoan.fechaPrestamo)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-start gap-3">
                        <User className="w-5 h-5 text-[#5ba4c7] mt-0.5" />
                        <div>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                            Beneficiario
                          </p>
                          <p className="text-base font-bold text-slate-800">
                            {selectedLoan.beneficiario}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Package2 className="w-5 h-5 text-[#5ba4c7] mt-0.5" />
                        <div>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                            Cantidad
                          </p>
                          <p className="text-base font-bold text-slate-800">
                            {selectedLoan.cantidad}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <Calendar className="w-5 h-5 text-[#5ba4c7] mt-0.5" />
                        <div>
                          <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                            Fecha esperada
                          </p>
                          <p className="text-base font-bold text-slate-800">
                            {formatDate(selectedLoan.fechaEsperada)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <hr className="border-slate-100" />

                <div>
                  <h3 className="text-lg font-bold text-slate-900 mb-6">
                    Registrar Devolución
                  </h3>
                  

                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">
                        Fecha de devolución
                      </label>
                      <input
                        type="date"
                        value={fechaDevolucion}
                        onChange={(e) => setFechaDevolucion(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all font-medium text-slate-800"
                      />
                    </div>

                    {selectedLoan && (() => {
                      let diasRetraso = 0;
                      if (selectedLoan.fechaEsperada) {
                        const devolucionD = new Date(fechaDevolucion + "T00:00:00");
                        const esperadaD = new Date(selectedLoan.fechaEsperada);
                        // Reset time to compare only dates
                        esperadaD.setHours(0, 0, 0, 0);
                        if (devolucionD > esperadaD) {
                          const diffTime = Math.abs(devolucionD.getTime() - esperadaD.getTime());
                          diasRetraso = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        }
                      }
                      
                      if (diasRetraso > 0) {
                        return (
                          <div className="flex items-center gap-3 bg-orange-50 border border-orange-200 text-orange-700 p-4 rounded-xl">
                            <AlertCircle size={20} className="text-orange-500" />
                            <div>
                              <p className="font-bold text-sm">Devolución con {diasRetraso} {diasRetraso === 1 ? 'día' : 'días'} de retraso</p>
                              <p className="text-xs opacity-80">La fecha límite esperada era el {formatDate(selectedLoan.fechaEsperada)}.</p>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    })()}

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">
                        Estado del aparato
                      </label>
                      <select
                        value={estadoAparato}
                        onChange={(e) => setEstadoAparato(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all font-medium text-slate-800"
                      >
                        <option>Bueno - Uso normal</option>
                        <option>Regular - Desgaste visible</option>
                        <option>Dañado - Daños significativos</option>
                        <option>Inutilizable - No apto para préstamo</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="flex items-center gap-3 cursor-pointer group">
                        <div className="relative">
                          <input
                            type="checkbox"
                            checked={requiereMantenimiento}
                            onChange={(e) => setRequiereMantenimiento(e.target.checked)}
                            className="w-5 h-5 text-[#5ba4c7] rounded-lg focus:ring-[#5ba4c7]/20 focus:ring-4 border-slate-300 transition-all cursor-pointer"
                          />
                        </div>
                        <span className="text-sm font-bold text-slate-700 group-hover:text-[#5ba4c7] transition-colors">
                          Requiere mantenimiento o reparación
                        </span>
                      </label>

                      {requiereMantenimiento && (
                        <div className="flex items-center gap-2 text-[#ff8a71] bg-[#ff8a71]/10 p-4 rounded-2xl border border-[#ff8a71]/20">
                          <AlertCircle size={18} />
                          <p className="text-xs font-black uppercase tracking-wider">
                            El aparato será marcado para revisión técnica
                          </p>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">
                        Multa o Cargo (Opcional)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={multaOCargo}
                        onChange={(e) => setMultaOCargo(e.target.value)}
                        placeholder="0.00"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all font-medium text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">
                        Observaciones
                      </label>
                      <textarea
                        value={observaciones}
                        onChange={(e) => setObservaciones(e.target.value)}
                        placeholder="Notas sobre el estado del aparato, daños encontrados, o comentarios adicionales..."
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all font-medium text-slate-800 min-h-[100px] resize-none"
                      />
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">
                          Fotografías de daños
                        </label>

                        <p className="text-xs text-slate-500 mb-3">
                          Puedes agregar imágenes como evidencia del estado del aparato.
                        </p>

                        <input
                          ref={inputFotosRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFotosChange}
                          className="hidden"
                        />

                        <button
                          type="button"
                          onClick={() => inputFotosRef.current?.click()}
                          className="w-full border-2 border-dashed border-[#5ba4c7]/20 rounded-3xl p-8 bg-[#5ba4c7]/5 hover:bg-[#5ba4c7]/10 transition-all flex flex-col items-center justify-center gap-3 group"
                        >
                          <div className="w-16 h-16 rounded-2xl bg-[#5ba4c7]/10 flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                            <Upload className="text-[#5ba4c7]" size={28} />
                          </div>
                          <div className="text-center">
                            <p className="font-black text-[#5ba4c7]">Subir fotografías</p>
                            <p className="text-xs text-slate-500 font-medium">PNG, JPG o JPEG</p>
                          </div>
                        </button>
                      </div>

                      {previewFotos.length > 0 && (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          {previewFotos.map((foto, index) => (
                            <div
                              key={index}
                              className="relative rounded-[28px] overflow-hidden border border-slate-100 bg-white shadow-sm group"
                            >
                              <img
                                src={foto}
                                alt={`Daño ${index + 1}`}
                                className="w-full h-40 object-cover group-hover:scale-110 transition-transform duration-500"
                              />

                              <button
                                type="button"
                                onClick={() => eliminarFoto(index)}
                                className="absolute top-3 right-3 bg-white/90 hover:bg-white p-2 rounded-xl shadow-lg backdrop-blur-sm transition-all hover:scale-110"
                              >
                                <X size={16} className="text-[#ff8a71]" />
                              </button>

                              <div className="p-3 flex items-center gap-2 bg-white/80 backdrop-blur-sm absolute bottom-0 left-0 right-0">
                                <Camera size={14} className="text-[#5ba4c7]" />
                                <p className="text-[10px] font-bold text-slate-600 truncate">
                                  {fotografiasDanios[index]?.name}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <button
                        onClick={handleRegistrarDevolucion}
                        className="w-full bg-[#5ba4c7] hover:bg-[#4a8ba9] text-white py-4 rounded-2xl font-black text-base shadow-lg shadow-[#5ba4c7]/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2.5"
                      >
                        <RotateCcw size={20} />
                        <span>Registrar Devolución</span>
                      </button>

                      <button
                        onClick={handleRegistrarDonacion}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-2xl font-black text-base shadow-lg shadow-emerald-600/30 transition-all active:scale-[0.98] flex items-center justify-center gap-2.5"
                        title="Donar este aparato de forma definitiva al beneficiario"
                      >
                        <Gift size={20} />
                        <span>Registrar como Donación</span>
                      </button>
                    </div>

                  </div>
                </div>
              </div>
            ) : (
              <div className="col-span-2 bg-white rounded-[40px] border border-slate-100 shadow-sm flex flex-col items-center justify-center p-20 text-center">
                <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mb-6">
                  <Package2 className="text-slate-200" size={40} />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">
                  Selecciona un préstamo
                </h3>
                <p className="text-slate-500 font-medium max-w-xs">
                  Elige un préstamo de la lista de la izquierda para registrar su devolución
                </p>
              </div>
            )}
          </div>


          
        </div>
      </main>
      {isHistorialModalOpen && (
  <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
    <div
      className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
      onClick={() => setIsHistorialModalOpen(false)}
    ></div>

    <div className="relative bg-white w-full max-w-6xl max-h-[85vh] rounded-[36px] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
      <div className="shrink-0 p-8 border-b border-slate-100 bg-[#f8fdfe] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#5ba4c7]/10 text-[#5ba4c7] flex items-center justify-center">
            <History size={28} />
          </div>

          <div>
            <h3 className="text-2xl font-black text-slate-900">
              Historial de Devoluciones
            </h3>
            <p className="text-sm text-slate-500 font-medium mt-1">
              Consulta, filtra y exporta las devoluciones registradas
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={18}
            />

            <input
              type="text"
              placeholder="Buscar registro..."
              value={busquedaHistorial}
              onChange={(e) => setBusquedaHistorial(e.target.value)}
              className="pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-[#5ba4c7]/10 focus:border-[#5ba4c7] transition-all text-sm font-medium w-72"
            />
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 bg-[#5ba4c7] hover:bg-[#4a8ba9] text-white px-5 py-3 rounded-2xl font-black text-sm shadow-lg shadow-[#5ba4c7]/20 transition-all active:scale-[0.98]"
          >
            <Download size={18} />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={() => setIsHistorialModalOpen(false)}
            className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 flex items-center justify-center transition-all"
            title="Cerrar"
          >
            <X size={22} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="overflow-x-auto rounded-[28px] border border-slate-100">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 sticky top-0 z-10">
              <tr className="border-b border-slate-100 text-sm text-slate-500">
                <th className="px-6 py-4 font-black">ID Registro</th>
                <th className="px-6 py-4 font-black">Préstamo Ref.</th>
                <th className="px-6 py-4 font-black">Beneficiario</th>
                <th className="px-6 py-4 font-black">Artículo</th>
                <th className="px-6 py-4 font-black">Fecha</th>
                <th className="px-6 py-4 font-black">Tipo / Estado</th>
                <th className="px-6 py-4 font-black">Multa/Cargo</th>
              </tr>
            </thead>

            <tbody className="text-sm divide-y divide-slate-100">
              {historialFiltrado.map((dev, index) => {
                const esDonacion = dev.estado_fisico_recibido === 'Donado' || dev.estado_prestamo === 'Donado' || (dev.observaciones_devolucion || '').includes('[DONACIÓN]');
                return (
                  <tr
                    key={index}
                    className="hover:bg-[#f8fdfe] transition-colors"
                  >
                    <td className="px-6 py-4 font-black text-slate-800">
                      {dev.id_devolucion}
                    </td>

                    <td className="px-6 py-4 text-slate-600 font-medium">
                      {dev.id_prestamo}
                    </td>

                    <td className="px-6 py-4 font-bold text-slate-800">
                      {dev.nombre_beneficiario}
                    </td>

                    <td className="px-6 py-4 text-slate-600 font-medium">
                      {dev.nombre_articulo}
                    </td>

                    <td className="px-6 py-4 text-slate-600 font-medium">
                      {new Date(dev.fecha_devolucion).toLocaleDateString('es-MX')}
                    </td>

                    <td className="px-6 py-4">
                      {esDonacion ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-purple-100 text-purple-800 border border-purple-200">
                          <Gift size={13} />
                          Donación
                        </span>
                      ) : (
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-black ${
                            dev.estado_fisico_recibido === 'Bueno'
                              ? 'bg-emerald-100 text-emerald-700'
                              : dev.estado_fisico_recibido === 'Regular'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {dev.estado_fisico_recibido}
                        </span>
                      )}
                    </td>

                    <td className="px-6 py-4 font-bold text-slate-700">
                      {esDonacion ? (
                        <span className="text-xs text-slate-400 font-medium">Exento</span>
                      ) : (
                        `$${parseFloat(dev.multa_o_cargo || '0').toFixed(2)}`
                      )}
                    </td>
                  </tr>
                );
              })}

              {historialFiltrado.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-16 text-center text-slate-500 font-bold"
                  >
                    No se encontraron devoluciones
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="shrink-0 px-8 py-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
        <p className="text-sm text-slate-500 font-bold">
          {historialFiltrado.length} registros encontrados
        </p>

        <button
          onClick={() => setIsHistorialModalOpen(false)}
          className="px-6 py-3 bg-white hover:bg-slate-100 text-slate-700 rounded-2xl font-black text-sm border border-slate-200 transition-all"
        >
          Cerrar
        </button>
      </div>
    </div>
  </div>
)}

      {ticketModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[40px] p-8 max-w-md w-full shadow-2xl relative">
            <button 
              onClick={() => setTicketModal(null)}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X size={24} />
            </button>
            
            <div className="text-center mb-8">
              <div className={`w-16 h-16 ${ticketModal.estadoFisico === 'Donado' || ticketModal.tipoOperacion === 'Donación Permanente' ? 'bg-purple-100 text-purple-700' : 'bg-[#5ba4c7]/10 text-[#5ba4c7]'} rounded-full flex items-center justify-center mx-auto mb-4`}>
                {ticketModal.estadoFisico === 'Donado' || ticketModal.tipoOperacion === 'Donación Permanente' ? (
                  <Gift size={32} />
                ) : (
                  <FileText size={32} />
                )}
              </div>
              <h3 className="text-2xl font-black text-slate-900">
                {ticketModal.estadoFisico === 'Donado' || ticketModal.tipoOperacion === 'Donación Permanente' ? 'Comprobante de Donación' : 'Ticket de Devolución'}
              </h3>
              <p className="text-slate-500 font-medium mt-1">
                {ticketModal.estadoFisico === 'Donado' || ticketModal.tipoOperacion === 'Donación Permanente' ? 'Aparato entregado de forma permanente' : 'Comprobante de recepción de aparato'}
              </p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-6 space-y-4 mb-8">
              <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                <span className="text-slate-500 text-sm font-bold">Folio de Registro</span>
                <span className="text-slate-900 font-black">#{ticketModal.id_devolucion}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                <span className="text-slate-500 text-sm font-bold">Fecha</span>
                <span className="text-slate-900 font-black">{ticketModal.fecha}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                <span className="text-slate-500 text-sm font-bold">Beneficiario</span>
                <span className="text-slate-900 font-black text-right">{ticketModal.beneficiario}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                <span className="text-slate-500 text-sm font-bold">Artículo</span>
                <span className="text-slate-900 font-black text-right">{ticketModal.aparato}</span>
              </div>
              <div className="flex justify-between items-center border-b border-slate-200 pb-4">
                <span className="text-slate-500 text-sm font-bold">Tipo / Estado</span>
                <span className={`font-black ${
                  ticketModal.estadoFisico === 'Donado' ? 'text-purple-700' :
                  ticketModal.estadoFisico === 'Bueno' ? 'text-emerald-600' : 
                  ticketModal.estadoFisico === 'Regular' ? 'text-amber-600' : 'text-rose-600'
                }`}>
                  {ticketModal.estadoFisico === 'Donado' ? 'Donación Permanente' : ticketModal.estadoFisico}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-sm font-bold">Multa / Cargo</span>
                <span className="text-slate-900 font-black">
                  {ticketModal.estadoFisico === 'Donado' ? 'Exento ($0.00)' : `$${ticketModal.multaOCargo.toFixed(2)}`}
                </span>
              </div>
              {ticketModal.observaciones && (
                <div className="border-t border-slate-200 pt-3">
                  <span className="text-slate-400 text-xs block font-bold mb-1">Observaciones:</span>
                  <p className="text-xs text-slate-600 italic">{ticketModal.observaciones}</p>
                </div>
              )}
            </div>

            <div className="flex gap-4">
              <button 
                onClick={() => window.print()}
                className="flex-1 bg-slate-900 hover:bg-slate-800 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-slate-900/20"
              >
                <Printer size={20} />
                <span>Imprimir</span>
              </button>
              <button 
                onClick={() => setTicketModal(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-800 py-3.5 rounded-xl font-bold transition-all"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};




export default Devoluciones;