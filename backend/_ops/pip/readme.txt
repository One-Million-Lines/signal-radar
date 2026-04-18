

#pip install pip-tools

cd backend
pip-compile _ops/pip/requirements.in
pip install -r _ops/pip/requirements.txt



# check what is outdated
pip list --oudated


# upgrade 
pip-compile --upgrade

