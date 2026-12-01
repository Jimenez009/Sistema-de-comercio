export const permitirRoles = (...rolesPermitidos) => {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        error: `Acceso prohibido: Se requiere uno de los roles [${rolesPermitidos.join(', ')}]`,
      });
    }
    next();
  };
};