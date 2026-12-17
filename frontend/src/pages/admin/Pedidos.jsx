import { useEffect, useState } from "react";
import {
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { useNavigate } from "react-router-dom";
import { Carregando, Erro } from "../../components/PageFeedback";
import { TituloPagina } from "../../components/TituloPagina";
import { listarPedidos, obterPaginaPedidos, obterTotalVendido } from "../../services/pedidoService";
import { formatarData, formatarMoeda, hojeLocal, statusPedido } from "../../utils/formatacao";
import FilterListAltIcon from "@mui/icons-material/FilterListAlt";

export function Pedidos() {
  const navegar = useNavigate();
  const [status, setStatus] = useState("");
  const [data, setData] = useState(() => dayjs(hojeLocal()));
  const [busca, setBusca] = useState("");
  const [pedidos, setPedidos] = useState([]);
  const [proxima, setProxima] = useState(null);
  const [totalVendido, setTotalVendido] = useState("0");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  async function carregar(evento) {
    if (evento) evento.preventDefault();
    setCarregando(true);
    setErro(null);
    try {
      const dataFormatada = data?.isValid() ? data.format("YYYY-MM-DD") : undefined;
      const [pagina, total] = await Promise.all([
        listarPedidos({
          ...(status ? { status } : {}),
          ...(dataFormatada ? { data: dataFormatada } : {}),
          ...(busca ? { search: busca } : {}),
        }),
        obterTotalVendido(dataFormatada),
      ]);
      setPedidos(pagina.results);
      setProxima(pagina.next);
      setTotalVendido(total.total_vendido);
    } catch (falha) {
      setErro(falha);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  return (
    <Stack spacing={2}>
      <TituloPagina>Pedidos</TituloPagina>
      <Paper
        component="form"
        onSubmit={carregar}
        sx={{
          p: 2,
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(4, 1fr)" },
          gap: 2,
        }}>
        <FormControl>
          <InputLabel id="filtro-status-label">Status</InputLabel>
          <Select
            labelId="filtro-status-label"
            label="Status"
            value={status}
            onChange={(evento) => setStatus(evento.target.value)}>
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(statusPedido).map(([valor, detalhe]) => (
              <MenuItem key={valor} value={valor}>
                {detalhe.titulo}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="pt-br">
          <DatePicker
            label="Dia"
            format="DD/MM/YYYY"
            value={data}
            onChange={(novaData) => {
              if (!novaData || novaData.isValid()) setData(novaData);
            }}
            slotProps={{ field: { clearable: true } }}
          />
        </LocalizationProvider>
        <TextField label="Buscar cliente" value={busca} onChange={(evento) => setBusca(evento.target.value)} />
        <Button type="submit" variant="contained">
          <FilterListAltIcon sx={{ mr: 1 }} />
          Filtrar
        </Button>
      </Paper>
      <Typography variant="h6">Total vendido no dia: {formatarMoeda(totalVendido)}</Typography>
      {erro && <Erro erro={erro} tentarNovamente={carregar} />}
      {carregando ? (
        <Carregando />
      ) : pedidos.length === 0 ? (
        <Typography>Nenhum pedido neste filtro.</Typography>
      ) : (
        <Paper sx={{ overflowX: "auto" }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Número</TableCell>
                <TableCell>Cliente</TableCell>
                <TableCell>Data</TableCell>
                <TableCell>Total</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pedidos.map((pedido) => (
                <TableRow
                  key={pedido.id}
                  hover
                  onClick={() => navegar(`/admin/pedidos/${pedido.id}`)}
                  sx={{ cursor: "pointer" }}>
                  <TableCell>#{pedido.id}</TableCell>
                  <TableCell>{pedido.cliente_nome}</TableCell>
                  <TableCell>{formatarData(pedido.criado_em)}</TableCell>
                  <TableCell>{formatarMoeda(pedido.total)}</TableCell>
                  <TableCell>
                    <Chip
                      label={statusPedido[pedido.status]?.titulo || pedido.status}
                      color={statusPedido[pedido.status]?.cor || "default"}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      )}
      {!carregando && proxima && (
        <Button
          onClick={async () => {
            setCarregando(true);
            setErro(null);
            try {
              const pagina = await obterPaginaPedidos(proxima);
              setPedidos((atuais) => [...atuais, ...pagina.results]);
              setProxima(pagina.next);
            } catch (falha) {
              setErro(falha);
            } finally {
              setCarregando(false);
            }
          }}>
          Carregar mais
        </Button>
      )}
    </Stack>
  );
}
